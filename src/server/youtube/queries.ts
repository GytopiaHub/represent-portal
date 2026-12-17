import "server-only";
import { db } from "@/db";
import { isOfficialCover } from "@/lib/covers";
import type { Channel, Video } from "./api";

export type { Channel, Video };

export type VideosResult =
  | { ok: true; channel: Channel; covers: Video[]; syncedAt: string; now: string }
  | { ok: false; message: string };

// Reads the copy that sync.ts saves once a day. Not cached: it is two small
// queries, on a page that already reads the session from the database.
export async function getChannelData(): Promise<VideosResult> {
  try {
    const [row, videos] = await Promise.all([
      db.query.youtubeChannel.findFirst(),
      db.query.youtubeVideos.findMany({ orderBy: (v, { desc }) => [desc(v.publishedAt)] }),
    ]);
    if (!row) return { ok: false, message: "The videos haven't been synced from YouTube yet." };
    const { title, handle, subscribers, views, syncedAt } = row;
    return {
      ok: true,
      channel: { title, handle, subscribers, views },
      covers: videos
        .filter((v) => isOfficialCover(v.title))
        .map((v) => ({ ...v, publishedAt: v.publishedAt.toISOString() })),
      syncedAt: syncedAt.toISOString(),
      now: new Date().toISOString(),
    };
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return { ok: false, message: "Couldn't load videos. Try again in a few minutes." };
  }
}
