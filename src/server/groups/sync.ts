import "server-only";
import { eq, inArray } from "drizzle-orm";
import { db, groupMembers, groups, type Db } from "@/db";
import { artistName, compareMembers, groupInArtist, groupInTitle, groupSlug, memberName } from "@/lib/groups";
import { fetchGroups, searchGroup, type WikiGroup } from "./wiki";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export type WikiData = {
  // False when the wiki couldn't be read, so stored groups and links are kept.
  reachable: boolean;
  // Stored groups' current pages, by group id.
  pages: Map<number, WikiGroup>;
  // Groups that aren't stored yet.
  added: WikiGroup[];
  // Which group each title is for: a stored one, one of added, or null.
  links: Map<string, { id: number } | { page: string } | null>;
};

// Everything the sync needs from the wiki, fetched before the first write.
// Never throws for a wiki failure: the videos still have to sync (NFR-4).
export async function readWiki(titles: string[]): Promise<WikiData> {
  const stored = await db.select({ id: groups.id, name: groups.name, wikiTitle: groups.wikiTitle }).from(groups);
  const names = stored.map((g) => g.name);
  const data: WikiData = { reachable: true, pages: new Map(), added: [], links: new Map() };
  const link = (name: string) => {
    const known = stored.find((g) => g.name.toLowerCase() === name.toLowerCase());
    return known && { id: known.id };
  };

  // Titles that name a stored group need no wiki, so they link even when it's down.
  const lookups = new Map<string, string[]>();
  for (const title of titles) {
    const group = groupInArtist(title, names);
    const known = group && link(group);
    data.links.set(title, known || null);
    if (known) continue;
    const search = group ?? artistName(title);
    lookups.set(search, [...(lookups.get(search) ?? []), title]);
  }

  try {
    const pages = await fetchGroups(stored.map((g) => g.wikiTitle ?? g.name));
    for (const g of stored) {
      const page = pages.get(g.wikiTitle ?? g.name);
      if (page) data.pages.set(g.id, page);
      else console.warn(`No member list on the wiki for ${g.name}, so its line-up was kept.`);
    }
    const found = await Promise.all([...lookups.keys()].map(async (s) => [s, s ? await searchGroup(s) : null] as const));
    for (const [search, group] of found) {
      const known = group && [...data.pages].find(([, p]) => p.page === group.page);
      if (group && !known && !data.added.some((a) => a.page === group.page)) data.added.push(group);
      for (const title of lookups.get(search)!) {
        const inTitle = group ? null : groupInTitle(title, names);
        data.links.set(title, known ? { id: known[0] } : group ? { page: group.page } : ((inTitle && link(inTitle)) || null));
      }
    }
  } catch (err) {
    console.error(`K-pop Wiki unavailable, so groups were kept as they are: ${err instanceof Error ? err.message : err}`);
    return { ...data, reachable: false, pages: new Map(), added: [] };
  }
  return data;
}

// Saves joiners, leavers and new groups. Stored names, order and types are typed
// by hand, so they're never changed. Returns each title's group id. Runs inside
// the video sync's transaction, under its lock.
export async function saveGroups(tx: Tx, wiki: WikiData): Promise<Map<string, number | null>> {
  const ids = new Map<string, number>();
  for (const g of wiki.added) {
    const [row] = await tx
      .insert(groups)
      .values({ slug: groupSlug(g.name), name: g.name, type: g.type, wikiTitle: g.page })
      .onConflictDoNothing()
      .returning({ id: groups.id });
    if (row) {
      ids.set(g.page, row.id);
      await tx.insert(groupMembers).values(
        g.members.map((m, i) => ({ groupId: row.id, name: memberName(m.name), position: i + 1, wikiTitle: m.page })),
      ).onConflictDoNothing();
      continue;
    }
    // Another sync added it since the wiki was read.
    const [existing] = await tx.select({ id: groups.id }).from(groups).where(eq(groups.wikiTitle, g.page));
    if (existing) ids.set(g.page, existing.id);
  }

  const groupIds = [...wiki.pages.keys()];
  if (groupIds.length > 0) {
    const members = await tx.select().from(groupMembers).where(inArray(groupMembers.groupId, groupIds));
    const rows = await tx.select({ id: groups.id, type: groups.type, wikiTitle: groups.wikiTitle }).from(groups);
    const taken = new Set(rows.map((g) => g.wikiTitle));
    const untyped = new Set(rows.filter((g) => !g.type).map((g) => g.id));
    for (const [id, page] of wiki.pages) {
      if (!taken.has(page.page)) {
        await tx.update(groups).set({ wikiTitle: page.page }).where(eq(groups.id, id));
        taken.add(page.page);
      }
      if (page.type && untyped.has(id)) await tx.update(groups).set({ type: page.type }).where(eq(groups.id, id));
      const ours = members.filter((m) => m.groupId === id);
      const { pairs, joined } = compareMembers(ours, page.members);
      for (const m of ours) {
        const match = pairs.get(m.id);
        const next = { active: !!match, wikiTitle: match?.page ?? m.wikiTitle };
        if (next.active === m.active && next.wikiTitle === m.wikiTitle) continue;
        await tx.update(groupMembers).set(next).where(eq(groupMembers.id, m.id));
      }
      const last = Math.max(0, ...ours.map((m) => m.position));
      if (joined.length > 0) {
        await tx
          .insert(groupMembers)
          .values(joined.map((m, i) => ({ groupId: id, name: memberName(m.name), position: last + i + 1, wikiTitle: m.page })))
          .onConflictDoNothing();
      }
    }
  }

  return new Map(
    [...wiki.links].map(([title, to]) => [title, to && ("id" in to ? to.id : (ids.get(to.page) ?? null))]),
  );
}
