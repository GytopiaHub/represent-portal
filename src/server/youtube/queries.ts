import "server-only";
import { eq, inArray } from "drizzle-orm";
import { crew, crewHandles, db, groups, youtubeCredits } from "@/db";
import { isOfficialCover } from "@/lib/covers";
import { compareRoles, creditMatcher, DANCER_ROLES, type Credit } from "@/lib/credits";
import type { GroupType } from "@/lib/groups";
import { isAdminRole } from "@/lib/roles";
import { requireUser } from "@/server/auth/session";
import type { Channel, Video } from "./api";

export type { Channel, Video };

export type CoverPerson = {
  name: string;
  // Their id on /members. Only set for admins, who can open that page.
  personId: number | null;
  credits: Pick<Credit, "role" | "character">[];
};
export type Cover = Video & { people: CoverPerson[] };

// The viewer's own credits on a cover and the group it covers, for the My covers tab.
export type MyCover = Video & {
  credits: Pick<Credit, "role" | "character">[];
  group: { id: number; type: GroupType | null } | null;
};

// isAdmin: whether the viewer can start a sync. mine: the covers the viewer
// danced in, newest first, or null when they have no crew row (such as the
// superadmin), which hides the My covers tab.
export type VideosResult = { isAdmin: boolean } & (
  | { ok: true; channel: Channel; covers: Cover[]; mine: MyCover[] | null; syncedAt: string; now: string }
  | { ok: false; message: string }
);

// Reads the copy that sync.ts saves once a day. Not cached: the queries are
// small, on a page that already reads the session from the database. The
// figures are public on YouTube, but the dashboard is for the crew.
export async function getChannelData(): Promise<VideosResult> {
  const viewer = await requireUser();
  const isAdmin = isAdminRole(viewer.role);
  try {
    const [row, videos, credits, people, oldHandles, me, groupRows] = await Promise.all([
      db.query.youtubeChannel.findFirst(),
      db.query.youtubeVideos.findMany({ orderBy: (v, { desc }) => [desc(v.publishedAt)] }),
      db
        .select()
        .from(youtubeCredits)
        // The sync stores dancers only, but rows from an older sync may not be replaced yet.
        .where(inArray(youtubeCredits.role, DANCER_ROLES))
        .orderBy(youtubeCredits.videoId, youtubeCredits.position),
      db.select({ id: crew.id, name: crew.name, instagram: crew.instagram }).from(crew),
      db.select().from(crewHandles),
      db.query.crew.findFirst({ columns: { id: true }, where: eq(crew.userId, viewer.id) }),
      db.select({ id: groups.id, type: groups.type }).from(groups),
    ]);
    if (!row) return { isAdmin, ok: false, message: "The videos haven't been synced from YouTube yet." };
    const match = creditMatcher(people, oldHandles);
    // One entry per person, so someone with two characters is listed once.
    const byVideo = new Map<string, Map<string, CoverPerson>>();
    const myCredits = new Map<string, MyCover["credits"]>();
    for (const c of credits) {
      const id = match(c);
      if (me && id === me.id) {
        const mineHere = myCredits.get(c.videoId) ?? [];
        myCredits.set(c.videoId, mineHere);
        mineHere.push({ role: c.role, character: c.character });
      }
      const key = id !== null ? `id:${id}` : (c.handle ?? `name:${c.name.toLowerCase()}`);
      const cast = byVideo.get(c.videoId) ?? new Map<string, CoverPerson>();
      byVideo.set(c.videoId, cast);
      const person = cast.get(key) ?? { name: c.name, personId: isAdmin ? id : null, credits: [] };
      cast.set(key, person);
      person.credits.push({ role: c.role, character: c.character });
    }
    const { title, handle, subscribers, views, syncedAt } = row;
    const groupById = new Map(groupRows.map((g) => [g.id, g]));
    const official = videos
      .filter((v) => isOfficialCover(v.title))
      .map(({ groupId, ...v }) => ({
        video: { ...v, publishedAt: v.publishedAt.toISOString() },
        group: groupId === null ? null : (groupById.get(groupId) ?? null),
      }));
    return {
      isAdmin,
      ok: true,
      channel: { title, handle, subscribers, views },
      covers: official.map(({ video }) => ({ ...video, people: [...(byVideo.get(video.id)?.values() ?? [])] })),
      // Only the viewer's own credits, never the rest of the cast.
      mine: me
        ? official.flatMap(({ video, group }) => {
            const mine = myCredits.get(video.id);
            return mine ? [{ ...video, group, credits: mine.sort((a, b) => compareRoles(a.role, b.role)) }] : [];
          })
        : null,
      syncedAt: syncedAt.toISOString(),
      now: new Date().toISOString(),
    };
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return { isAdmin, ok: false, message: "Couldn't load videos. Try again in a few minutes." };
  }
}
