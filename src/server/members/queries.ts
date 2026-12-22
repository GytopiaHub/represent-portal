import "server-only";
import { and, asc, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { crew, crewHandles, db, user, youtubeCredits, youtubeVideos } from "@/db";
import { isOfficialCover } from "@/lib/covers";
import type { CrewList, CrewState } from "@/lib/crew";
import { compareRoles, creditMatcher, DANCER_ROLES, type Credit } from "@/lib/credits";
import type { Role } from "@/lib/roles";
import { requireAdmin } from "@/server/auth/session";

export type CrewRow = {
  id: number;
  name: string;
  instagram: string | null;
  list: CrewList;
  state: CrewState;
  // The linked account's email, or the invited one.
  email: string | null;
  inviteUrl: string | null;
  inviteExpiresAt: Date | null;
  account: { id: string; image: string | null; role: Role } | null;
  isViewer: boolean;
  // Old or misspelled handles that also count as theirs.
  oldHandles: string[];
  // The ones they danced in, newest first.
  videos: { id: string; credits: Pick<Credit, "role" | "character">[] }[];
};

export type CreditedVideo = {
  title: string;
  thumbnail: string;
  publishedAt: string;
  durationSeconds: number;
};

// Dancer credits that match nobody on the list. With no handle, the name is all there is.
export type UnmatchedCredit = { name: string; handle: string | null; videos: string[] };

// unlinked: accounts that can use the portal but have no crew row yet.
export type MembersData = {
  people: CrewRow[];
  unlinked: { id: string; name: string; email: string }[];
  // Keyed by id, so a video isn't repeated for everyone in it.
  videos: Record<string, CreditedVideo>;
  unmatched: UnmatchedCredit[];
};

// Linked people first, then anyone with a live invite or a reserved email. An
// expired invite needs a new link, so it sits with the people not invited.
const STATE_ORDER: Record<CrewState, number> = { linked: 0, invited: 1, assigned: 1, expired: 2, none: 2 };

// Not cached: it reads the session, and admins expect to see an accepted
// invite straight away. The superadmin is left out for every viewer (SRS 6.5),
// so the browser never receives their row.
export async function listCrew(): Promise<MembersData> {
  const viewer = await requireAdmin();
  const [rows, unlinked, credits, oldHandles] = await Promise.all([
    db
      .select({ crew, email: user.email, image: user.image, role: user.role })
      .from(crew)
      .leftJoin(user, eq(user.id, crew.userId))
      .orderBy(asc(crew.name), asc(crew.id)),
    db
      .select({ id: user.id, name: user.name, email: user.email })
      .from(user)
      .leftJoin(crew, eq(crew.userId, user.id))
      .where(and(eq(user.status, "approved"), ne(user.role, "superadmin"), isNull(crew.id)))
      .orderBy(asc(user.name)),
    db
      .select({ credit: youtubeCredits, video: youtubeVideos })
      .from(youtubeCredits)
      .innerJoin(youtubeVideos, eq(youtubeVideos.id, youtubeCredits.videoId))
      // The sync stores dancers only, but rows from an older sync may not be replaced yet.
      .where(inArray(youtubeCredits.role, DANCER_ROLES))
      .orderBy(desc(youtubeVideos.publishedAt), asc(youtubeVideos.id), asc(youtubeCredits.position)),
    db.select().from(crewHandles).orderBy(asc(crewHandles.handle)),
  ]);

  const match = creditMatcher(
    rows.map((r) => r.crew),
    oldHandles,
  );
  const videos: MembersData["videos"] = {};
  const videosOf = new Map<number, CrewRow["videos"]>();
  const unmatched = new Map<string, UnmatchedCredit>();
  for (const { credit: c, video: v } of credits) {
    // Hides a video at once when its tag is added to the extras, before the next sync deletes it.
    if (!isOfficialCover(v.title)) continue;
    videos[v.id] ??= {
      title: v.title,
      thumbnail: v.thumbnail,
      publishedAt: v.publishedAt.toISOString(),
      durationSeconds: v.durationSeconds,
    };
    const id = match(c);
    if (id === null) {
      const key = c.handle ?? `name:${c.name.toLowerCase()}`;
      const entry = unmatched.get(key) ?? { name: c.name, handle: c.handle, videos: [] };
      unmatched.set(key, entry);
      if (!entry.videos.includes(v.id)) entry.videos.push(v.id);
      continue;
    }
    const theirs = videosOf.get(id) ?? [];
    videosOf.set(id, theirs);
    // Rows come one video at a time, so theirs can only be the last one.
    if (theirs.at(-1)?.id !== v.id) theirs.push({ id: v.id, credits: [] });
    theirs.at(-1)!.credits.push({ role: c.role, character: c.character });
  }
  for (const v of [...videosOf.values()].flat()) v.credits.sort((a, b) => compareRoles(a.role, b.role));

  const now = Date.now();
  const people = rows.map(({ crew: c, email, image, role }): CrewRow => {
    const state: CrewState = c.userId
      ? "linked"
      : !c.inviteEmail
        ? "none"
        : !c.inviteExpiresAt
          ? "assigned"
          : c.inviteExpiresAt.getTime() > now
            ? "invited"
            : "expired";
    return {
      id: c.id,
      name: c.name,
      instagram: c.instagram,
      list: c.list,
      state,
      email: email ?? c.inviteEmail,
      inviteUrl:
        state === "invited" && c.inviteToken
          ? new URL(`/invite/${c.inviteToken}`, process.env.BETTER_AUTH_URL).toString()
          : null,
      inviteExpiresAt: c.inviteExpiresAt,
      account: c.userId && role ? { id: c.userId, image, role } : null,
      isViewer: c.userId === viewer.id,
      oldHandles: oldHandles.filter((h) => h.crewId === c.id && h.handle !== c.instagram).map((h) => h.handle),
      videos: videosOf.get(c.id) ?? [],
    };
  });
  // The sort is stable, so each group keeps the query's name order.
  people.sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state]);
  return { people, unlinked, videos, unmatched: [...unmatched.values()] };
}
