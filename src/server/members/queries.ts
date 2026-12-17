import "server-only";
import { and, asc, eq, isNull, ne } from "drizzle-orm";
import { crew, db, user } from "@/db";
import type { CrewList, CrewState } from "@/lib/crew";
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
};

// unlinked: accounts that can use the portal but have no crew row yet.
export type MembersData = { people: CrewRow[]; unlinked: { id: string; name: string; email: string }[] };

// Linked people first, then anyone with a live invite or a reserved email. An
// expired invite needs a new link, so it sits with the people not invited.
const STATE_ORDER: Record<CrewState, number> = { linked: 0, invited: 1, assigned: 1, expired: 2, none: 2 };

// Not cached: it reads the session, and admins expect to see an accepted
// invite straight away. The superadmin is left out for every viewer (SRS 6.5),
// so the browser never receives their row.
export async function listCrew(): Promise<MembersData> {
  const viewer = await requireAdmin();
  const [rows, unlinked] = await Promise.all([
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
  ]);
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
    };
  });
  // The sort is stable, so each group keeps the query's name order.
  people.sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state]);
  return { people, unlinked };
}
