import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminRole, type Role, type Status } from "@/lib/roles";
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

// For /profile, which pending accounts must still reach to see they're waiting.
export async function requireSignedIn(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return user;
}

// Pending accounts can't use the portal yet, so they go to /profile.
export async function requireUser(): Promise<CurrentUser> {
  const user = await requireSignedIn();
  if (user.status !== "approved") redirect("/profile");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!isAdminRole(user.role)) redirect("/profile");
  return user;
}
