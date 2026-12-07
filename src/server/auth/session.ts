import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Role, Status } from "@/lib/roles";
import { auth } from "./auth";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  status: Status;
};

// Reads the request's cookies, so callers must sit behind <Suspense>
// (Cache Components). Better Auth reads the user row on every call (no cookie
// cache), so a role change or approval takes effect on the next request.
// connection() keeps the lookup out of the prefetched shell: Partial
// Prefetching resolves headers() there, and the Neon driver's handshake uses
// crypto.randomBytes, which Next rejects during prerender.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  await connection();
  const data = await auth.api.getSession({ headers: await headers() });
  if (!data) return null;
  const { id, name, email, image, role, status } = data.user;
  return { id, name, email, image: image ?? null, role: role as Role, status: status as Status };
}

// Pending accounts count as signed out for anything that needs a member.
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.status !== "approved") redirect("/profile");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/profile");
  return user;
}
