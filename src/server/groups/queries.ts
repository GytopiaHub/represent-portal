import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import type { GroupType } from "@/lib/groups";
import { requireUser } from "@/server/auth/session";
import { getGroupImages, type Photo } from "./images";

export type { Photo };
export type Member = { name: string; image: string | null };

export type Group = {
  slug: string;
  name: string;
  type: GroupType | null;
  // Latest comeback photo, or null to show the fallback.
  image: Photo | null;
  // Current members, in official line order.
  members: Member[];
};

export type GroupsResult = { ok: true; groups: Group[] } | { ok: false; message: string };

type Row = { slug: string; name: string; type: GroupType | null; wikiTitle: string | null; members: { name: string; wikiTitle: string | null }[] };

// Not cached itself: the groups and their photos are cached separately so a
// failed photo lookup retries within minutes instead of sitting in the hourly
// groups cache (an outer cacheLife overrides inner ones). The session check
// sits out here because a "use cache" scope can't read the request.
export async function getGroups(): Promise<GroupsResult> {
  await requireUser();
  const data = await loadGroups();
  if (!data.ok) return data;
  const images = await getGroupImages(data.groups);
  const groups = data.groups.map((g) => ({
    slug: g.slug,
    name: g.name,
    type: g.type,
    image: images[g.slug]?.group ?? null,
    members: g.members.map(({ name }) => ({ name, image: images[g.slug]?.members[name] ?? null })),
  }));
  return { ok: true, groups };
}

// Groups change only when the video sync runs, and it expires the "groups" tag,
// so they're cached instead of waking Neon on every visit.
async function loadGroups(): Promise<{ ok: true; groups: Row[] } | { ok: false; message: string }> {
  "use cache";
  cacheTag("groups");
  try {
    const rows = await db.query.groups.findMany({
      columns: { slug: true, name: true, type: true, wikiTitle: true },
      with: {
        members: {
          columns: { name: true, wikiTitle: true },
          where: (m, { eq }) => eq(m.active, true),
          orderBy: (m, { asc }) => [asc(m.position)],
        },
      },
    });
    cacheLife("hours");
    const groups = rows
      // In JS rather than SQL so "aespa" sorts with the A's whatever the DB collation.
      .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
    return { ok: true, groups };
  } catch (err) {
    // A short lifetime so an outage clears within minutes, not an hour.
    cacheLife("minutes");
    console.error(err instanceof Error ? err.message : err);
    return { ok: false, message: "Couldn't load groups. Try again in a few minutes." };
  }
}
