import "server-only";
import { getTableColumns, ne, notInArray, sql } from "drizzle-orm";
import { db, youtubeChannel, youtubeCredits, youtubeVideos } from "@/db";
import { isOfficialCover } from "@/lib/covers";
import { fetchChannel } from "./api";

// Any constant works, as long as no other advisory lock uses it.
const SYNC_LOCK = 610_001;

// Replaces the stored copy of the channel with what YouTube has now, official
// covers only: extras are never saved, and stored ones are deleted. Safe to
// run again: Vercel can call a cron job twice, or skip a day.
export async function syncVideos() {
  // Everything is fetched before the first write, so a YouTube failure leaves
  // the last good copy in place.
  const { id, channel, videos: uploads } = await fetchChannel();
  const videos = uploads.filter((v) => isOfficialCover(v.title));
  if (videos.length === 0) throw new Error("YouTube returned no official covers, so nothing was saved.");

  const syncedAt = new Date();
  // Drizzle ignores the credits key here, which has its own table.
  const rows = videos.map((v) => ({ ...v, publishedAt: new Date(v.publishedAt) }));
  const credits = videos.flatMap((v) => v.credits.map((c, position) => ({ ...c, videoId: v.id, position })));
  const c = getTableColumns(youtubeVideos);
  const incoming = (column: { name: string }) => sql`excluded.${sql.identifier(column.name)}`;

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${SYNC_LOCK})`);

    const channelRow = { ...channel, syncedAt };
    await tx
      .insert(youtubeChannel)
      .values({ id, ...channelRow })
      .onConflictDoUpdate({ target: youtubeChannel.id, set: channelRow });
    await tx.delete(youtubeChannel).where(ne(youtubeChannel.id, id));

    await tx
      .insert(youtubeVideos)
      .values(rows)
      .onConflictDoUpdate({
        target: youtubeVideos.id,
        set: {
          title: incoming(c.title),
          thumbnail: incoming(c.thumbnail),
          publishedAt: incoming(c.publishedAt),
          durationSeconds: incoming(c.durationSeconds),
          views: incoming(c.views),
          likes: incoming(c.likes),
          comments: incoming(c.comments),
        },
      });
    await tx.delete(youtubeVideos).where(
      notInArray(
        youtubeVideos.id,
        rows.map((r) => r.id),
      ),
    );

    await tx.delete(youtubeCredits);
    if (credits.length > 0) await tx.insert(youtubeCredits).values(credits);
  });

  return { videos: rows.length, credits: credits.length, syncedAt: syncedAt.toISOString() };
}
