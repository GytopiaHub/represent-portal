// Order matches the Postgres enum, where new values go last.
export const ROLES = ["admin", "member", "superadmin"] as const;
export type Role = (typeof ROLES)[number];

// The roles admins can give out on /members. Only db:seed grants superadmin (SRS 6.5).
export const ASSIGNABLE_ROLES = ["admin", "member"] as const satisfies readonly Role[];
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  member: "Member",
  superadmin: "Superadmin",
};

export function isAdminRole(role: Role): boolean {
  return role === "admin" || role === "superadmin";
}

// A new Google account starts pending and can do nothing until an admin approves it.
export const STATUSES = ["pending", "approved"] as const;
export type Status = (typeof STATUSES)[number];
