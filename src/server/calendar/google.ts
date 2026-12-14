import "server-only";
import { CALENDAR_SCOPES, LEGACY_CALENDAR_SCOPE, type GoogleCalendar } from "@/lib/calendar";
import { auth } from "../auth/auth";

// Google Calendar API v3. Two calls, neither of which can see event titles:
// calendarList.list for the picker:
//   https://developers.google.com/workspace/calendar/api/v3/reference/calendarList/list
// freebusy.query for busy times:
//   https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query
const API = "https://www.googleapis.com/calendar/v3";

// The token is dead or the member took access away: they need to connect again.
export class GoogleAuthError extends Error {}

export class GoogleApiError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string | undefined,
  ) {
    super(`Google Calendar request failed: ${status} ${reason ?? ""}`.trim());
  }
}

export type GoogleAccess =
  | { status: "ok"; token: string }
  | { status: "not-connected" | "upgrade" | "reconnect" };

export async function getGoogleAccess(requestHeaders: Headers): Promise<GoogleAccess> {
  const accounts = await auth.api.listUserAccounts({ headers: requestHeaders });
  const google = accounts.find((a) => a.providerId === "google");
  if (!google) return { status: "not-connected" };
  if (!CALENDAR_SCOPES.every((s) => google.scopes.includes(s))) {
    return { status: google.scopes.includes(LEGACY_CALENDAR_SCOPE) ? "upgrade" : "not-connected" };
  }
  try {
    // Refreshes the token when it has expired, using the refresh token from
    // the connect flow. Fails when Google no longer accepts that.
    const { accessToken } = await auth.api.getAccessToken({ body: { accountId: google.id }, headers: requestHeaders });
    return { status: "ok", token: accessToken };
  } catch {
    return { status: "reconnect" };
  }
}

async function call<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (res.ok) return (await res.json()) as T;
  const body = (await res.json().catch(() => null)) as { error?: { errors?: { reason?: string }[] } } | null;
  const reason = body?.error?.errors?.[0]?.reason;
  // 401: the token is dead. insufficientPermissions: the member removed
  // calendar access in their Google account. Both need a new grant.
  if (res.status === 401 || reason === "insufficientPermissions") throw new GoogleAuthError();
  throw new GoogleApiError(res.status, reason);
}

type ListEntry = {
  id: string;
  summary?: string;
  summaryOverride?: string;
  backgroundColor?: string;
  primary?: boolean;
  accessRole?: string;
  deleted?: boolean;
};

// Primary first, then by name. Hidden calendars are left out, as in Google's
// own sidebar. 250 is the most one page holds, far more than anyone has.
export async function listCalendars(token: string): Promise<GoogleCalendar[]> {
  const params = new URLSearchParams({
    maxResults: "250",
    fields: "items(id,summary,summaryOverride,backgroundColor,primary,accessRole,deleted)",
  });
  const data = await call<{ items?: ListEntry[] }>(token, `/users/me/calendarList?${params}`);
  return (data.items ?? [])
    .filter((c) => !c.deleted)
    .map((c) => ({
      id: c.id,
      name: c.summaryOverride?.trim() || c.summary?.trim() || "(No name)",
      color: c.backgroundColor && /^#[0-9a-f]{6}$/i.test(c.backgroundColor) ? c.backgroundColor : null,
      primary: Boolean(c.primary),
      shared: !c.primary && c.accessRole !== "owner",
    }))
    .sort((a, b) => Number(b.primary) - Number(a.primary) || a.name.localeCompare(b.name));
}

type FreeBusy = { calendars?: Record<string, { busy?: { start: string; end: string }[]; errors?: unknown[] }> };

// Google doesn't document how long a range one free/busy query accepts, so a
// long range is asked for in windows of this length.
const WINDOW_MS = 30 * 86_400_000;

// Busy times across the given calendars, and the IDs Google wouldn't answer
// for (for example a shared calendar the member lost access to). An event that
// crosses a window edge comes back in two pieces, which mergeBlocks() joins.
// One failed request fails them all: a missing month would look free.
export async function queryBusy(token: string, ids: string[], from: Date, to: Date) {
  const windows: { timeMin: string; timeMax: string }[] = [];
  for (let start = from.getTime(); start < to.getTime(); start += WINDOW_MS) {
    const end = Math.min(start + WINDOW_MS, to.getTime());
    windows.push({ timeMin: new Date(start).toISOString(), timeMax: new Date(end).toISOString() });
  }
  const items = ids.map((id) => ({ id }));
  const answers = await Promise.all(
    windows.map((range) =>
      call<FreeBusy>(token, "/freeBusy", { method: "POST", body: JSON.stringify({ ...range, items }) }),
    ),
  );
  const busy: { start: string; end: string }[] = [];
  const failed = new Set<string>();
  for (const data of answers) {
    for (const id of ids) {
      const entry = data.calendars?.[id];
      if (!entry || entry.errors?.length) failed.add(id);
      else busy.push(...(entry.busy ?? []));
    }
  }
  return { busy, failed: [...failed] };
}
