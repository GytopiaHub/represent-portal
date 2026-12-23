import "server-only";
import { desc, getTableColumns, isNull, ne, notInArray, sql } from "drizzle-orm";
import { db, youtubeChannel, youtubeCredits, youtubeVideos } from "@/db";
import { isOfficialCover } from "@/lib/covers";
import { songLabel } from "@/lib/groups";
import { readWiki, saveGroups } from "@/server/groups/sync";
import { fetchChannel } from "./api";

// Any constant works, as long as no other advisory lock uses it.
const SYNC_LOCK = 610_001;

// Replaces the stored copy of the channel with what YouTube has now, official
// covers only: extras are never saved, and stored ones are deleted. Also links
// each cover to its group and refreshes the line-ups (SRS 6.2). Safe to run
// again: Vercel can call a cron job twice, or skip a day.
export async function syncVideos() {
  // Everything is fetched before the first write, so a YouTube failure leaves
  // the last good copy in place.
  const { id, channel, videos: uploads } = await fetchChannel();
  const videos = uploads.filter((v) => isOfficialCover(v.title));
  if (videos.length === 0) throw new Error("YouTube returned no official covers, so nothing was saved.");
  const wiki = await readWiki(videos.map((v) => v.title));

  const syncedAt = new Date();
  const credits = videos.flatMap((v) => v.credits.map((c, position) => ({ ...c, videoId: v.id, position })));
  const c = getTableColumns(youtubeVideos);
  const incoming = (column: { name: string }) => sql`excluded.${sql.identifier(column.name)}`;

  const unmatched = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${SYNC_LOCK})`);

    const groupIds = await saveGroups(tx, wiki);
    // Drizzle ignores the credits key here, which has its own table.
    const rows = videos.map((v) => ({ ...v, publishedAt: new Date(v.publishedAt), groupId: groupIds.get(v.title) ?? null }));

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
          // Without the wiki, a cover with no match may just be one we couldn't look up.
          groupId: wiki.reachable ? incoming(c.groupId) : sql`coalesce(${incoming(c.groupId)}, ${c.groupId})`,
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

    return tx
      .select({ title: youtubeVideos.title })
      .from(youtubeVideos)
      .where(isNull(youtubeVideos.groupId))
      .orderBy(desc(youtubeVideos.publishedAt));
  });

  return {
    videos: videos.length,
    credits: credits.length,
    // Covers with no group, as "ARTIST - SONG".
    unmatched: unmatched.map((v) => songLabel(v.title)),
    wikiReachable: wiki.reachable,
    addedGroups: wiki.added.map((g) => g.name),
    syncedAt: syncedAt.toISOString(),
  };
}
