// Availability only (SRS 6.6): the calendar list for the picker, and busy
// times from Google's free/busy query. Neither scope can read event titles.
// The connect button and the server both check for exactly these scopes.
export const CALENDAR_SCOPES = [
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.events.freebusy",
];
// The scope members granted before v2.14. Holding only this one means they
// connected under the old page and need to connect again.
export const LEGACY_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events.readonly";
export const CALENDAR_DAYS = 365;
// Google's free/busy query answers for at most 50 calendars at once.
export const MAX_CALENDARS = 50;
export const MAX_WORK_BLOCKS = 10;
export const DEFAULT_TIME_ZONE = "Asia/Singapore";
// Free time is only worth listing during waking hours.
export const FREE_FROM_MINUTE = 9 * 60;
export const FREE_TO_MINUTE = 22 * 60;
export const FREE_MIN_MINUTES = 30;

export type BusyKind = "busy" | "work";
// ISO instants. Google time is merged across calendars, so blocks of one kind
// never overlap each other.
export type BusyBlock = { start: string; end: string; kind: BusyKind };

export type GoogleCalendar = {
  id: string;
  name: string;
  color: string | null;
  primary: boolean;
  // Someone else's calendar the member can see, rather than one they own.
  shared: boolean;
};

// days: 0 (Sunday) to 6. start and end: minutes from midnight. An end at or
// before the start runs past midnight into the next day.
export type WorkBlock = { days: number[]; start: number; end: number };
export type WorkSchedule = { enabled: boolean; timeZone: string; blocks: WorkBlock[] };

export type GoogleState =
  | { status: "connected"; calendars: GoogleCalendar[]; chosen: string[]; unreadable: string[] }
  | { status: "not-connected" | "reconnect" | "upgrade"; email: string }
  | { status: "error" };

export type CalendarData = { from: string; to: string; busy: BusyBlock[]; work: WorkSchedule; google: GoogleState };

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

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const offsetFormats = new Map<string, Intl.DateTimeFormat>();

// How far the zone's wall clock is ahead of UTC at this instant, in ms.
function zoneOffset(ms: number, timeZone: string): number {
  let format = offsetFormats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    offsetFormats.set(timeZone, format);
  }
  const p = Object.fromEntries(format.formatToParts(new Date(ms)).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}

// The instant a wall-clock time happens on a date in a zone. The offset is
// checked a second time because the first guess can land across a daylight
// saving change. A time skipped by the change moves forward by the gap.
export function zonedTime(key: string, minute: number, timeZone: string): number {
  const [y, m, d] = key.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d, 0, minute);
  const first = wall - zoneOffset(wall, timeZone);
  const second = wall - zoneOffset(first, timeZone);
  return second === first ? first : Math.max(first, second);
}

// The work schedule as busy blocks between from and to. Blocks are laid out
// in the schedule's own zone, so 9am stays the member's 9am wherever the page
// is viewed from.
export function expandWork(schedule: WorkSchedule, from: number, to: number): BusyBlock[] {
  if (!schedule.enabled || schedule.blocks.length === 0) return [];
  const zone = schedule.timeZone;
  const out: BusyBlock[] = [];
  const last = dayKey(new Date(to), zone);
  // Start a day early so a night shift from the day before is included.
  for (let key = addDays(dayKey(new Date(from), zone), -1); key <= last; key = addDays(key, 1)) {
    const weekday = keyToUtc(key).getUTCDay();
    for (const block of schedule.blocks) {
      if (!block.days.includes(weekday)) continue;
      const start = zonedTime(key, block.start, zone);
      const end = zonedTime(block.end > block.start ? key : addDays(key, 1), block.end, zone);
      const s = Math.max(start, from);
      const e = Math.min(end, to);
      if (e > s) out.push({ start: new Date(s).toISOString(), end: new Date(e).toISOString(), kind: "work" });
    }
  }
  return mergeBlocks(out);
}

// Joins overlapping or touching blocks of the same kind.
export function mergeBlocks(blocks: BusyBlock[]): BusyBlock[] {
  const sorted = [...blocks].sort((a, b) => a.kind.localeCompare(b.kind) || Date.parse(a.start) - Date.parse(b.start));
  const out: BusyBlock[] = [];
  for (const b of sorted) {
    const last = out[out.length - 1];
    if (last && last.kind === b.kind && Date.parse(b.start) <= Date.parse(last.end)) {
      if (Date.parse(b.end) > Date.parse(last.end)) last.end = b.end;
    } else {
      out.push({ ...b });
    }
  }
  return out.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

// "HH:MM" from a time input, as minutes from midnight.
export function parseClock(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h < 24 && m < 60 ? h * 60 + m : null;
}

export function toClock(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

// Checks a schedule sent from the browser. Returns the cleaned schedule, or a
// message to show when something is off.
export function parseWorkSchedule(input: unknown): WorkSchedule | string {
  const bad = "Those work hours didn't make sense. Refresh and try again.";
  if (typeof input !== "object" || input === null) return bad;
  const { enabled, timeZone, blocks } = input as Record<string, unknown>;
  if (typeof enabled !== "boolean" || typeof timeZone !== "string" || !isTimeZone(timeZone)) return bad;
  if (!Array.isArray(blocks) || blocks.length > MAX_WORK_BLOCKS) return bad;
  const clean: WorkBlock[] = [];
  for (const block of blocks) {
    if (typeof block !== "object" || block === null) return bad;
    const { days, start, end } = block as Record<string, unknown>;
    const isMinute = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1440;
    if (!Array.isArray(days) || !isMinute(start) || !isMinute(end)) return bad;
    if (!days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) return bad;
    if (days.length === 0) return "Pick at least one day for each work time.";
    if (start === end) return "A work time can't start and end at the same time.";
    clean.push({ days: [...new Set(days as number[])].sort(), start, end });
  }
  return { enabled, timeZone, blocks: clean };
}
