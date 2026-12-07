// Read-only access to events, nothing else (SRS 6.6). The connect button and
// the server both check for exactly this scope.
export const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events.readonly";
export const CALENDAR_DAYS = 30;
export const CALENDAR_MAX_EVENTS = 50;

export type CalendarEvent = {
  id: string;
  title: string;
  location: string | null;
  link: string | null;
  allDay: boolean;
  // Timed events: ISO instants. All-day events: YYYY-MM-DD dates with an
  // exclusive end, as Google sends them, because they have no time zone.
  start: string;
  end: string;
};

export type CalendarResult =
  | { status: "connected"; events: CalendarEvent[]; from: string; to: string; truncated: boolean }
  | { status: "not-connected"; email: string }
  | { status: "reconnect"; email: string }
  | { status: "error" };

// Days are handled as YYYY-MM-DD keys in the viewer's time zone, so the grid
// never depends on the server's zone. en-CA formats dates as YYYY-MM-DD.
export function dayKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

// Keys stand for calendar dates, so date maths runs in UTC where no day is
// skipped or repeated by daylight saving.
export function keyToUtc(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(key: string, days: number): string {
  const d = keyToUtc(key);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Every day an event touches. A timed event ending at midnight doesn't spill
// into the next day.
export function eventDays(event: CalendarEvent, timeZone: string): string[] {
  const first = event.allDay ? event.start : dayKey(new Date(event.start), timeZone);
  const last = event.allDay ? addDays(event.end, -1) : dayKey(new Date(Date.parse(event.end) - 1), timeZone);
  const days = [first];
  // Capped so a months-long event can't stall the page.
  while (days.length < 62 && days[days.length - 1] < last) days.push(addDays(days[days.length - 1], 1));
  return days;
}
