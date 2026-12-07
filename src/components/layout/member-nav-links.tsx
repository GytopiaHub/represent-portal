import { getCurrentUser } from "@/server/auth/session";
import { NavLink } from "./nav-link";

// Only hides the tabs. /calendar and /members check the session themselves (SEC-1).
export async function MemberNavLinks() {
  const user = await getCurrentUser();
  if (user?.status !== "approved") return null;
  return (
    <>
      <NavLink href="/calendar" icon="calendar">
        Calendar
      </NavLink>
      {user.role === "admin" && (
        <NavLink href="/members" icon="members">
          Members
        </NavLink>
      )}
    </>
  );
}
