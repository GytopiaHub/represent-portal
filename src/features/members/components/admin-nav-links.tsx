import { NavLink } from "@/components/layout/nav-link";
import { getCurrentUser } from "@/server/auth/session";

// Only hides the tab. /members and its actions check the role themselves (SEC-1).
export async function AdminNavLinks() {
  const user = await getCurrentUser();
  if (user?.status !== "approved" || user.role !== "admin") return null;
  return (
    <NavLink href="/members" icon="members">
      Members
    </NavLink>
  );
}
