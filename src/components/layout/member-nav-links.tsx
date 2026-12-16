import { isAdminRole } from "@/lib/roles";
import { getCurrentUser } from "@/server/auth/session";
import { NavLink } from "./nav-link";

// Pending accounts see only Profile. This only hides the tabs: each portal page
// checks the session itself (SEC-1).
export async function MemberNavLinks() {
  const user = await getCurrentUser();
  if (user?.status !== "approved") return null;
  return (
    <>
      <NavLink href="/dashboard" icon="dashboard">
        Dashboard
      </NavLink>
      <NavLink href="/groups" icon="groups">
        Groups
      </NavLink>
      <NavLink href="/calendar" icon="calendar">
        Calendar
      </NavLink>
      {isAdminRole(user.role) && (
        <NavLink href="/members" icon="members">
          Members
        </NavLink>
      )}
    </>
  );
}
