import "server-only";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import { connection } from "next/server";
import { crew, db, user } from "@/db";
import { maskEmail } from "@/lib/crew";

// An invite that can still be accepted: the person is on the members list,
// nobody has claimed them, and it hasn't expired.
const isLive = () =>
  and(
    eq(crew.list, "members"),
    isNull(crew.userId),
    or(isNull(crew.inviteExpiresAt), gt(crew.inviteExpiresAt, new Date())),
  );

export async function hasInvite(email: string): Promise<boolean> {
  const rows = await db
    .select({ id: crew.id })
    .from(crew)
    .where(and(eq(crew.inviteEmail, email.toLowerCase()), isLive()))
    .limit(1);
  return rows.length > 0;
}

// Runs on every sign-in. The match is on the account's Google-verified email,
// never on the link's token, so a forwarded link is no use to anyone else.
export async function acceptInvite(userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [account] = await tx
      .select({ email: user.email, verified: user.emailVerified, role: user.role })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");
    // The superadmin stays off the crew list (SRS 6.5).
    if (!account?.verified || account.role === "superadmin") return;
    const linked = await tx.select({ id: crew.id }).from(crew).where(eq(crew.userId, userId));
    if (linked.length > 0) return;
    const claimed = await tx
      .update(crew)
      .set({ userId, inviteEmail: null, inviteToken: null, inviteExpiresAt: null })
      .where(and(eq(crew.inviteEmail, account.email), isLive()))
      .returning({ id: crew.id });
    if (claimed.length > 0) await tx.update(user).set({ status: "approved" }).where(eq(user.id, userId));
  });
}

export type Invite = { name: string; instagram: string | null; emailHint: string };

// Public: anyone with the link can call this, so the email is masked.
export async function getInvite(token: string): Promise<Invite | null> {
  await connection();
  const [row] = await db
    .select({ name: crew.name, instagram: crew.instagram, email: crew.inviteEmail })
    .from(crew)
    .where(and(eq(crew.inviteToken, token), isLive()));
  return row?.email ? { name: row.name, instagram: row.instagram, emailHint: maskEmail(row.email) } : null;
}
