"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, user } from "@/db";
import { ASSIGNABLE_ROLES, type AssignableRole } from "@/lib/roles";
import { requireAdmin } from "@/server/auth/session";

export type ActionResult = { ok: true } | { ok: false; message: string };

const GONE = "That account has changed since the page loaded. Refresh and try again.";

// Server actions are reachable by direct POST, so each one checks the caller
// is an admin itself rather than trusting the page that rendered the button.

export async function approveMember(userId: string): Promise<ActionResult> {
  await requireAdmin();
  const rows = await db
    .update(user)
    .set({ status: "approved", role: "member" })
    .where(and(eq(user.id, userId), eq(user.status, "pending")))
    .returning({ id: user.id });
  if (rows.length === 0) return { ok: false, message: GONE };
  refresh();
  return { ok: true };
}

// Deleting the row cascades to its sessions and accounts. The person can
// sign in again later to send a fresh request.
export async function rejectRequest(userId: string): Promise<ActionResult> {
  await requireAdmin();
  const rows = await db
    .delete(user)
    .where(and(eq(user.id, userId), eq(user.status, "pending")))
    .returning({ id: user.id });
  if (rows.length === 0) return { ok: false, message: GONE };
  refresh();
  return { ok: true };
}

export async function setRole(userId: string, role: AssignableRole): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!ASSIGNABLE_ROLES.includes(role)) return { ok: false, message: "Unknown role." };
  // Stepping down is for another admin to decide, so nobody demotes themselves by accident.
  if (userId === me.id) return { ok: false, message: "You can't change your own role. Ask another admin." };

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    // Lock every admin row so two admins demoting each other at the same time
    // can't both pass the check and leave the crew with no admin. The superadmin
    // counts, because they can always promote someone.
    const admins = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(inArray(user.role, ["admin", "superadmin"]), eq(user.status, "approved")))
      .for("update");
    const isAdmin = admins.some((a) => a.id === userId);
    if (role === "member" && isAdmin && admins.length === 1) {
      return { ok: false, message: "The crew needs at least one admin. Make someone else an admin first." };
    }
    // A superadmin's id matches no row here, so the reply is the same as for an
    // unknown account and doesn't reveal them.
    const rows = await tx
      .update(user)
      .set({ role })
      .where(and(eq(user.id, userId), eq(user.status, "approved"), ne(user.role, "superadmin")))
      .returning({ id: user.id });
    return rows.length === 0 ? { ok: false, message: GONE } : { ok: true };
  });

  if (result.ok) refresh();
  return result;
}
