import "server-only";
import { inArray } from "drizzle-orm";
import { crew, crewHandles, db, youtubeCredits } from "@/db";
import { isOfficialCover } from "@/lib/covers";
import { creditMatcher, DANCER_ROLES, type Credit } from "@/lib/credits";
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
