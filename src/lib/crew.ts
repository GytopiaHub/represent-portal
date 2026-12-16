// Crew list rules shared by the members page, its server actions and
// scripts/import-crew.ts.

// "past" holds people credited on the channel who aren't in the crew.
export const CREW_LISTS = ["members", "past"] as const;
export type CrewList = (typeof CREW_LISTS)[number];

export const INVITE_DAYS = 14;

// linked: has a Google account. invited: a link is waiting to be accepted.
// assigned: an email is reserved by the import and links on first sign-in.
export type CrewState = "linked" | "invited" | "assigned" | "expired" | "none";

export function parseName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw.trim().replace(/\s+/g, " ");
  return name.length > 0 && name.length <= 60 ? name : null;
}

// Takes "@name", "name" or a profile link. Empty means no Instagram (null);
// undefined means it isn't a valid handle.
export function parseInstagram(raw: unknown): string | null | undefined {
  if (raw === null) return null;
  if (typeof raw !== "string") return undefined;
  const handle = raw
    .trim()
    .toLowerCase()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, "")
    .replace(/[/?].*$/, "")
    .replace(/^@/, "");
  if (handle === "") return raw.trim() === "" ? null : undefined;
  return /^[a-z0-9._]{1,30}$/.test(handle) ? handle : undefined;
}

export function parseEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

// For the public accept page, which anyone holding the link can open.
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}***@${domain}`;
}
