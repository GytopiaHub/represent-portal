import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { crew, crewHandles, db, youtubeCredits, youtubeVideos } from "@/db";
import { yearOf } from "@/lib/channel-stats";
import { isOfficialCover } from "@/lib/covers";
import { compareRoles, creditMatcher, DANCER_ROLES, type Credit } from "@/lib/credits";
import { isAdminRole } from "@/lib/roles";
import { requireSignedIn, requireUser } from "@/server/auth/session";
import type { Channel, Video } from "./api";

export type { Channel, Video };

export type CoverPerson = {
  name: string;
  // Their id on /members. Only set for admins, who can open that page.
  personId: number | null;
  credits: Pick<Credit, "role" | "character">[];
};
export type Cover = Video & { people: CoverPerson[] };

// isAdmin: whether the viewer can start a sync.
export type VideosResult = { isAdmin: boolean } & (
  | { ok: true; channel: Channel; covers: Cover[]; syncedAt: string; now: string }
  | { ok: false; message: string }
);

// Reads the copy that sync.ts saves once a day. Not cached: the queries are
// small, on a page that already reads the session from the database. The
// figures are public on YouTube, but the dashboard is for the crew.
export async function getChannelData(): Promise<VideosResult> {
  const viewer = await requireUser();
  const isAdmin = isAdminRole(viewer.role);
  try {
    const [row, videos, credits, people, oldHandles] = await Promise.all([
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
    ]);
    if (!row) return { isAdmin, ok: false, message: "The videos haven't been synced from YouTube yet." };
    const match = creditMatcher(people, oldHandles);
    // One entry per person, so someone with two characters is listed once.
    const byVideo = new Map<string, Map<string, CoverPerson>>();
    for (const c of credits) {
      const id = match(c);
      const key = id !== null ? `id:${id}` : (c.handle ?? `name:${c.name.toLowerCase()}`);
      const cast = byVideo.get(c.videoId) ?? new Map<string, CoverPerson>();
      byVideo.set(c.videoId, cast);
      const person = cast.get(key) ?? { name: c.name, personId: isAdmin ? id : null, credits: [] };
      cast.set(key, person);
      person.credits.push({ role: c.role, character: c.character });
    }
    const { title, handle, subscribers, views, syncedAt } = row;
    return {
      isAdmin,
      ok: true,
      channel: { title, handle, subscribers, views },
      covers: videos
        .filter((v) => isOfficialCover(v.title))
        .map((v) => ({ ...v, publishedAt: v.publishedAt.toISOString(), people: [...(byVideo.get(v.id)?.values() ?? [])] })),
      syncedAt: syncedAt.toISOString(),
      now: new Date().toISOString(),
    };
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return { isAdmin, ok: false, message: "Couldn't load videos. Try again in a few minutes." };
  }
}

export type MyCover = {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  durationSeconds: number;
  credits: Pick<Credit, "role" | "character">[];
};

// thisYear counts covers from the current calendar year in Singapore.
export type MyCoversResult =
  | { ok: true; covers: MyCover[]; year: number; thisYear: number }
  | { ok: false; message: string };

// The covers the viewer danced in, newest first, for /profile (SRS 6.4). Null
// for pending accounts and for accounts with no crew row, such as the
// superadmin. It doesn't redirect pending accounts, because they are already
// on /profile. Only the viewer's own credits leave the server.
export async function getMyCovers(): Promise<MyCoversResult | null> {
  const viewer = await requireSignedIn();
  if (viewer.status !== "approved") return null;
  try {
    const me = await db.query.crew.findFirst({ columns: { id: true }, where: eq(crew.userId, viewer.id) });
    if (!me) return null;
    const [credits, people, oldHandles] = await Promise.all([
      db
        .select({ credit: youtubeCredits, video: youtubeVideos })
        .from(youtubeCredits)
        .innerJoin(youtubeVideos, eq(youtubeVideos.id, youtubeCredits.videoId))
        // The sync stores dancers only, but rows from an older sync may not be replaced yet.
        .where(inArray(youtubeCredits.role, DANCER_ROLES))
        .orderBy(desc(youtubeVideos.publishedAt), asc(youtubeVideos.id), asc(youtubeCredits.position)),
      db.select({ id: crew.id, name: crew.name, instagram: crew.instagram }).from(crew),
      db.select().from(crewHandles),
    ]);
    // Matched against the whole list, as the other pages do, so a handle that
    // is someone else's now counts as theirs and not as an old one of the viewer's.
    const match = creditMatcher(people, oldHandles);
    const covers: MyCover[] = [];
    for (const { credit: c, video: v } of credits) {
      if (!isOfficialCover(v.title) || match(c) !== me.id) continue;
      // Rows come one video at a time, so a second credit can only be for the last one.
      if (covers.at(-1)?.id !== v.id) {
        covers.push({
          id: v.id,
          title: v.title,
          thumbnail: v.thumbnail,
          publishedAt: v.publishedAt.toISOString(),
          durationSeconds: v.durationSeconds,
          credits: [],
        });
      }
      covers.at(-1)!.credits.push({ role: c.role, character: c.character });
    }
    for (const v of covers) v.credits.sort((a, b) => compareRoles(a.role, b.role));
    const year = yearOf(new Date());
    return { ok: true, covers, year, thisYear: covers.filter((v) => yearOf(v.publishedAt) === year).length };
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return { ok: false, message: "Couldn't load your covers. Try again in a few minutes." };
  }
}
