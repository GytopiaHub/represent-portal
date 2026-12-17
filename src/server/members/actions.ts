"use server";

import { randomBytes } from "node:crypto";
import { and, eq, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import { refresh } from "next/cache";
import { crew, crewHandles, db, session, user, type Db } from "@/db";
import { INVITE_DAYS, parseEmail, parseInstagram, parseName } from "@/lib/crew";
import { ASSIGNABLE_ROLES, type AssignableRole } from "@/lib/roles";
import { requireAdmin } from "@/server/auth/session";

export type ActionResult = { ok: true } | { ok: false; message: string };
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const fail = (message: string): ActionResult => ({ ok: false, message });
const GONE = "This person has changed since the page loaded. Refresh and try again.";
const LAST_ADMIN = "The crew needs at least one admin. Make someone else an admin first.";
const NO_INVITE = { inviteEmail: null, inviteToken: null, inviteExpiresAt: null };

const newInvite = () => ({
  inviteToken: randomBytes(24).toString("base64url"),
  inviteExpiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000),
});

const isId = (id: unknown): id is number => Number.isInteger(id) && (id as number) > 0 && (id as number) < 2 ** 31;

// Two admins can save the same handle or email at once and both pass the
// check, in which case the table's unique constraint decides.
function isDuplicate(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}

// Locks every admin row so two admins removing each other at the same time
// can't both pass the check and leave the crew with no admin. The superadmin
// counts, because they can always promote someone.
async function isLastAdmin(tx: Tx, userId: string): Promise<boolean> {
  const admins = await tx
    .select({ id: user.id })
    .from(user)
    .where(and(inArray(user.role, ["admin", "superadmin"]), eq(user.status, "approved")))
    .for("update");
  return admins.length === 1 && admins[0].id === userId;
}

// Server actions are reachable by direct POST, so each one checks the caller
// is an admin, and every value, itself rather than trusting the page.

// id is null to add someone. New people go on the members list. Changing a
// handle keeps the old one, so their older video credits stay linked.
export async function savePerson(id: number | null, input: { name: unknown; instagram: unknown }): Promise<ActionResult> {
  await requireAdmin();
  const name = parseName(input?.name);
  const instagram = parseInstagram(input?.instagram);
  if (!name) return fail("Enter a name of up to 60 characters.");
  if (instagram === undefined) return fail("That doesn't look like an Instagram name. Use letters, numbers, dots and underscores.");
  if (id !== null && !isId(id)) return fail(GONE);
  try {
    const saved = await db.transaction(async (tx) => {
      if (id === null) {
        await tx.insert(crew).values({ name, instagram, list: "members" });
      } else {
        const [before] = await tx.select().from(crew).where(eq(crew.id, id)).for("update");
        if (!before) return false;
        await tx.update(crew).set({ name, instagram }).where(eq(crew.id, id));
        if (before.instagram && before.instagram !== instagram) await keepHandle(tx, before.instagram, id);
      }
      // It's a current handle now, so it stops being anyone's old one.
      if (instagram) await tx.delete(crewHandles).where(eq(crewHandles.handle, instagram));
      return true;
    });
    if (!saved) return fail(GONE);
  } catch (error) {
    if (isDuplicate(error)) return fail(`@${instagram} is already on the list. Check Members and Past credits.`);
    throw error;
  }
  refresh();
  return { ok: true };
}

// Records an old or misspelled handle, so credits that use it count as theirs.
async function keepHandle(tx: Tx, handle: string, crewId: number) {
  await tx
    .insert(crewHandles)
    .values({ handle, crewId })
    .onConflictDoUpdate({ target: crewHandles.handle, set: { crewId } });
}

// For a credited handle that matches nobody.
export async function assignHandle(rawHandle: string, id: number): Promise<ActionResult> {
  await requireAdmin();
  const handle = parseInstagram(rawHandle);
  if (!handle || !isId(id)) return fail(GONE);
  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [person] = await tx.select({ id: crew.id }).from(crew).where(eq(crew.id, id)).for("update");
    if (!person) return fail(GONE);
    const [owner] = await tx.select({ name: crew.name }).from(crew).where(eq(crew.instagram, handle));
    if (owner) return fail(`@${handle} already belongs to ${owner.name}.`);
    await keepHandle(tx, handle, id);
    return { ok: true };
  });
  if (result.ok) refresh();
  return result;
}

// For one person listed twice, usually after a change of handle. The handles
// and their credits move to the other entry and this one is deleted.
export async function mergePerson(id: number, intoId: number): Promise<ActionResult> {
  await requireAdmin();
  if (!isId(id) || !isId(intoId) || id === intoId) return fail(GONE);
  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    // Locked in id order, so two opposite merges at once can't deadlock.
    const rows = await tx
      .select()
      .from(crew)
      .where(inArray(crew.id, [id, intoId]))
      .orderBy(crew.id)
      .for("update");
    const from = rows.find((r) => r.id === id);
    if (!from || rows.length !== 2) return fail(GONE);
    if (from.userId || from.inviteEmail) {
      return fail(`${from.name} has an account or an invite. Remove it first, or merge the other way round.`);
    }
    await tx.update(crewHandles).set({ crewId: intoId }).where(eq(crewHandles.crewId, id));
    await tx.delete(crew).where(eq(crew.id, id));
    if (from.instagram) await keepHandle(tx, from.instagram, intoId);
    return { ok: true };
  });
  if (result.ok) refresh();
  return result;
}

// Makes a link for the admin to send. An email that already belongs to an
// approved account with no crew row is linked straight away instead.
export async function createInvite(id: number, rawEmail: string): Promise<ActionResult> {
  await requireAdmin();
  if (!isId(id)) return fail(GONE);
  const email = parseEmail(rawEmail);
  if (!email) return fail("Enter a full email address.");
  let result: ActionResult;
  try {
    result = await db.transaction(async (tx): Promise<ActionResult> => {
      const [person] = await tx.select().from(crew).where(eq(crew.id, id)).for("update");
      if (!person || person.list !== "members" || person.userId) return fail(GONE);

      const [invited] = await tx
        .select({ name: crew.name })
        .from(crew)
        .where(and(eq(crew.inviteEmail, email), ne(crew.id, id)));
      if (invited) return fail(`That email is already invited as ${invited.name}. Cancel that invite first.`);

      const [account] = await tx
        .select({ id: user.id, role: user.role, status: user.status, linkedTo: crew.name })
        .from(user)
        .leftJoin(crew, eq(crew.userId, user.id))
        .where(eq(user.email, email));
      if (account?.role === "superadmin") return fail("That email can't be invited.");
      if (account?.linkedTo) return fail(`That Google account is already linked to ${account.linkedTo}.`);
      if (account?.status === "approved") {
        await tx.update(crew).set({ userId: account.id, ...NO_INVITE }).where(eq(crew.id, id));
        return { ok: true };
      }
      await tx.update(crew).set({ inviteEmail: email, ...newInvite() }).where(eq(crew.id, id));
      return { ok: true };
    });
  } catch (error) {
    if (isDuplicate(error)) return fail("That email was just used for someone else. Refresh and try again.");
    throw error;
  }
  if (result.ok) refresh();
  return result;
}

// A new link with a fresh expiry. The old link stops working.
export async function renewInvite(id: number): Promise<ActionResult> {
  await requireAdmin();
  if (!isId(id)) return fail(GONE);
  const rows = await db
    .update(crew)
    .set(newInvite())
    .where(and(eq(crew.id, id), eq(crew.list, "members"), isNull(crew.userId), isNotNull(crew.inviteEmail)))
    .returning({ id: crew.id });
  if (rows.length === 0) return fail(GONE);
  refresh();
  return { ok: true };
}

export async function cancelInvite(id: number): Promise<ActionResult> {
  await requireAdmin();
  if (!isId(id)) return fail(GONE);
  const rows = await db
    .update(crew)
    .set(NO_INVITE)
    .where(and(eq(crew.id, id), isNull(crew.userId), isNotNull(crew.inviteEmail)))
    .returning({ id: crew.id });
  if (rows.length === 0) return fail(GONE);
  refresh();
  return { ok: true };
}

// Takes away portal access too: the account goes back to pending and is signed
// out everywhere. It stays linked, so moving them back restores it.
export async function moveToPast(id: number): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!isId(id)) return fail(GONE);
  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [person] = await tx.select().from(crew).where(eq(crew.id, id)).for("update");
    if (!person || person.list !== "members") return fail(GONE);
    if (person.userId === me.id) return fail("You can't move yourself. Ask another admin.");
    if (person.userId) {
      if (await isLastAdmin(tx, person.userId)) return fail(LAST_ADMIN);
      await tx.update(user).set({ status: "pending" }).where(eq(user.id, person.userId));
      await tx.delete(session).where(eq(session.userId, person.userId));
    }
    await tx.update(crew).set({ list: "past", ...NO_INVITE }).where(eq(crew.id, id));
    return { ok: true };
  });
  if (result.ok) refresh();
  return result;
}

export async function moveToMembers(id: number): Promise<ActionResult> {
  await requireAdmin();
  if (!isId(id)) return fail(GONE);
  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [person] = await tx
      .update(crew)
      .set({ list: "members" })
      .where(and(eq(crew.id, id), eq(crew.list, "past")))
      .returning({ userId: crew.userId });
    if (!person) return fail(GONE);
    if (person.userId) await tx.update(user).set({ status: "approved" }).where(eq(user.id, person.userId));
    return { ok: true };
  });
  if (result.ok) refresh();
  return result;
}

// Disconnects the Google account and takes away its access. The account itself
// stays, so its calendar settings are still there if the person is invited
// back. userId is the account the admin saw, in case the row was relinked since.
export async function unlinkAccount(id: number, userId: string): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!isId(id) || typeof userId !== "string") return fail(GONE);
  if (userId === me.id) return fail("You can't unlink yourself. Ask another admin.");
  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [person] = await tx.select().from(crew).where(eq(crew.id, id)).for("update");
    if (!person || person.userId !== userId) return fail(GONE);
    if (await isLastAdmin(tx, userId)) return fail(LAST_ADMIN);
    await tx.update(crew).set({ userId: null }).where(eq(crew.id, id));
    // Back to member, so linking the account again later can't quietly make it an admin.
    await tx.update(user).set({ status: "pending", role: "member" }).where(eq(user.id, userId));
    await tx.delete(session).where(eq(session.userId, userId));
    return { ok: true };
  });
  if (result.ok) refresh();
  return result;
}

export async function setRole(userId: string, role: AssignableRole): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!ASSIGNABLE_ROLES.includes(role)) return fail("Unknown role.");
  // Stepping down is for another admin to decide, so nobody demotes themselves by accident.
  if (userId === me.id) return fail("You can't change your own role. Ask another admin.");

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    if (role === "member" && (await isLastAdmin(tx, userId))) return fail(LAST_ADMIN);
    // A superadmin's id matches no row here, so the reply is the same as for an
    // unknown account and doesn't reveal them.
    const rows = await tx
      .update(user)
      .set({ role })
      .where(and(eq(user.id, userId), eq(user.status, "approved"), ne(user.role, "superadmin")))
      .returning({ id: user.id });
    return rows.length === 0 ? fail(GONE) : { ok: true };
  });

  if (result.ok) refresh();
  return result;
}
