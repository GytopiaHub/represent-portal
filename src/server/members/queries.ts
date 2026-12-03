import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, user } from "@/db";
import type { Role } from "@/lib/roles";
import { requireAdmin } from "@/server/auth/session";

export type MemberRow = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  createdAt: Date;
};

// viewerId marks the admin's own row as "(you)".
export type MembersData = { viewerId: string; requests: MemberRow[]; members: MemberRow[] };

const columns = {
  id: user.id,
  name: user.name,
  email: user.email,
  image: user.image,
  role: user.role,
  createdAt: user.createdAt,
};

// Not cached: it reads the session, and admins expect to see a request the
// moment it arrives.
export async function listMembers(): Promise<MembersData> {
  const viewer = await requireAdmin();
  const [requests, members] = await Promise.all([
    db.select(columns).from(user).where(eq(user.status, "pending")).orderBy(asc(user.createdAt)),
    db.select(columns).from(user).where(eq(user.status, "approved")).orderBy(asc(user.name)),
  ]);
  return { viewerId: viewer.id, requests, members };
}
