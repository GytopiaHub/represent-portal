import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { queryPages } from "./wiki";

// Photos come from the K-pop Wiki, whose editors keep each group and idol
// page's lead image on the newest concept photo. We only link to them
// (SRS 2.1: URLs only, never stored). https://www.mediawiki.org/wiki/Extension:PageImages
const GROUP_WIDTH = 960;
const MEMBER_WIDTH = 480;

// Wiki page titles come from the video sync, and are null until it has run.
type Lookup = { slug: string; name: string; wikiTitle: string | null; members: { name: string; wikiTitle: string | null }[] };
export type Photo = { src: string; width: number; height: number };
// Size is kept so the page can tell portrait photos from landscape ones.
export type GroupImages = { group: Photo | null; members: Record<string, string | null> };

export async function getGroupImages(groups: Lookup[]): Promise<Record<string, GroupImages>> {
  "use cache";
  cacheTag("group-images");
  try {
    const result = await lookup(groups);
    // New photos go up with each comeback, so once a day is fresh enough.
    cacheLife("days");
    return result;
  } catch (err) {
    cacheLife("minutes");
    console.error(`Group photos unavailable: ${err instanceof Error ? err.message : err}`);
    return {};
  }
}

const photos = (titles: string[], width: number) =>
  queryPages([...new Set(titles)], { prop: "pageimages", piprop: "thumbnail", pithumbsize: String(width), pilimit: "max" });

async function lookup(groups: Lookup[]) {
  const [groupPages, memberPages] = await Promise.all([
    photos(
      groups.map((g) => g.wikiTitle ?? g.name),
      GROUP_WIDTH,
    ),
    photos(
      groups.flatMap((g) => g.members.flatMap((m) => m.wikiTitle ?? [])),
      MEMBER_WIDTH,
    ),
  ]);

  const result: Record<string, GroupImages> = {};
  for (const g of groups) {
    const t = groupPages.get(g.wikiTitle ?? g.name)?.thumbnail;
    result[g.slug] = {
      group: t ? { src: t.source, width: t.width, height: t.height } : null,
      members: Object.fromEntries(
        g.members.map((m) => [m.name, (m.wikiTitle && memberPages.get(m.wikiTitle)?.thumbnail?.source) || null]),
      ),
    };
  }
  return result;
}
