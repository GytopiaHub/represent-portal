import "server-only";
import { headers } from "next/headers";
import { CALENDAR_DAYS, CALENDAR_MAX_EVENTS, CALENDAR_SCOPE, type CalendarEvent, type CalendarResult } from "@/lib/calendar";
import { auth } from "../auth/auth";
import { requireUser } from "../auth/session";

// Google Calendar API v3, events.list on the member's primary calendar:
// https://developers.google.com/workspace/calendar/api/v3/reference/events/list
// Events are personal, so nothing here is cached, stored or logged.
const EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

type GoogleTime = { date?: string; dateTime?: string };
type GoogleEvent = {
  id: string;
  status?: string;
  summary?: string;
  location?: string;
  htmlLink?: string;
  start?: GoogleTime;
  end?: GoogleTime;
};
type GoogleError = { error?: { errors?: { reason?: string }[] } };

export async function getUpcomingEvents(): Promise<CalendarResult> {
  const user = await requireUser();
  const requestHeaders = await headers();

  const accounts = await auth.api.listUserAccounts({ headers: requestHeaders });
  const google = accounts.find((a) => a.providerId === "google");
  if (!google?.scopes.includes(CALENDAR_SCOPE)) return { status: "not-connected", email: user.email };

  let accessToken: string;
  try {
    // Refreshes the token when it has expired, using the refresh token from
    // the connect flow. Fails when Google no longer accepts that.
    ({ accessToken } = await auth.api.getAccessToken({ body: { accountId: google.id }, headers: requestHeaders }));
  } catch {
    return { status: "reconnect", email: user.email };
  }

  const from = new Date();
  const to = new Date(from.getTime() + CALENDAR_DAYS * 86_400_000);
  const url = new URL(EVENTS_URL);
  url.search = new URLSearchParams({
    timeMin: from.toISOString(),
    timeMax: to.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: String(CALENDAR_MAX_EVENTS),
    fields: "nextPageToken,items(id,status,summary,location,htmlLink,start,end)",
  }).toString();

  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as GoogleError | null;
    const reason = body?.error?.errors?.[0]?.reason;
    // 401: the token is dead. insufficientPermissions: the member removed
    // calendar access in their Google account. Both need a new grant.
    if (res.status === 401 || reason === "insufficientPermissions") return { status: "reconnect", email: user.email };
    // Status and reason only: never the token or the member's data.
    console.error(`Google Calendar request failed: ${res.status} ${reason ?? ""}`.trim());
    return { status: "error" };
  }

  const data = (await res.json()) as { items?: GoogleEvent[]; nextPageToken?: string };
  const events = (data.items ?? []).flatMap((e): CalendarEvent[] => {
    const start = e.start?.dateTime ?? e.start?.date;
    const end = e.end?.dateTime ?? e.end?.date;
    if (e.status === "cancelled" || !start || !end) return [];
    return [
      {
        id: e.id,
        title: e.summary?.trim() || "(No title)",
        location: e.location?.trim() || null,
        link: e.htmlLink ?? null,
        allDay: !e.start?.dateTime,
        start,
        end,
      },
    ];
  });

  return { status: "connected", events, from: from.toISOString(), to: to.toISOString(), truncated: Boolean(data.nextPageToken) };
}
