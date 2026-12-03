export const ROLES = ["admin", "member"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  member: "Member",
};

// A new Google account starts pending and can do nothing until an admin approves it.
export const STATUSES = ["pending", "approved"] as const;
export type Status = (typeof STATUSES)[number];
