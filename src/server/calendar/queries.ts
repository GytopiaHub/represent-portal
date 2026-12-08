import "server-only";
import { headers } from "next/headers";
import {
  CALENDAR_DAYS,
  expandWork,
  mergeBlocks,
  type BusyBlock,
  type CalendarData,
  type GoogleState,
} from "@/lib/calendar";
import { requireUser } from "../auth/session";
import { GoogleAuthError, getGoogleAccess, listCalendars, queryBusy } from "./google";
import { loadSettings } from "./settings";

// Busy times are personal, so nothing here is cached, stored or logged.
// Only the HTTP status and Google's reason are logged on failure.
export async function getCalendar(): Promise<CalendarData> {
  const user = await requireUser();
  const requestHeaders = await headers();
  const from = new Date();
  const to = new Date(from.getTime() + CALENDAR_DAYS * 86_400_000);

  const [stored, access] = await Promise.all([loadSettings(user.id), getGoogleAccess(requestHeaders)]);
  const work = expandWork(stored.work, from.getTime(), to.getTime());
  const result = (busy: BusyBlock[], google: GoogleState): CalendarData => ({
    from: from.toISOString(),
    to: to.toISOString(),
    busy: mergeBlocks([...busy, ...work]),
    work: stored.work,
    google,
  });

  if (access.status !== "ok") return result([], { status: access.status, email: user.email });

  try {
    const calendars = await listCalendars(access.token);
    const known = new Set(calendars.map((c) => c.id));
    // Calendars removed in Google since the member chose them drop out here.
    const chosen = stored.calendarsChosen
      ? stored.calendarIds.filter((id) => known.has(id))
      : calendars.filter((c) => c.primary).map((c) => c.id);
    const { busy, failed } = chosen.length
      ? await queryBusy(access.token, chosen, from, to)
      : { busy: [], failed: [] };
    return result(
      busy.map((b) => ({ start: b.start, end: b.end, kind: "busy" })),
      { status: "connected", calendars, chosen, unreadable: failed },
    );
  } catch (error) {
    if (error instanceof GoogleAuthError) return result([], { status: "reconnect", email: user.email });
    console.error(error instanceof Error ? error.message : "Google Calendar request failed");
    // Work hours still show, so the page stays useful while Google is down (NFR-4).
    return result([], { status: "error" });
  }
}
