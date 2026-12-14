"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  addDays,
  dayKey,
  FREE_FROM_MINUTE,
  FREE_MIN_MINUTES,
  FREE_TO_MINUTE,
  keyToUtc,
  zonedTime,
  type BusyBlock,
  type BusyKind,
} from "@/lib/calendar";
import { cn } from "@/lib/utils";

const noop = () => () => {};
// A Monday, to name the weekday columns in the viewer's language.
const A_MONDAY = "2023-01-02";

export const KIND_LABEL: Record<BusyKind, string> = { busy: "Busy", work: "Work" };
// Google time is solid, work is hatched, and both always carry their label,
// so the two never differ by colour alone (NFR-3).
export const KIND_CLASS: Record<BusyKind, string> = { busy: "bg-primary text-primary-foreground", work: "bg-work" };

// The server can't know the viewer's time zone, so it renders Singapore time
// (SRS 1.3) and the client swaps in its own zone and language on hydration,
// as LocalTime does on the dashboard.
function useViewerZone() {
  const value = useSyncExternalStore(
    noop,
    () => `${navigator.language}|${Intl.DateTimeFormat().resolvedOptions().timeZone}`,
    () => "en-SG|Asia/Singapore",
  );
  const [locale, timeZone] = value.split("|");
  return { locale, timeZone };
}

// A busy block cut to one day. startsBefore and endsAfter say whether it
// reaches the day's edges, so a block from midnight to midnight reads "All day".
type Slice = { kind: BusyKind; start: number; end: number; startsBefore: boolean; endsAfter: boolean };

type Props = { busy: BusyBlock[]; from: string; to: string; children?: ReactNode };

export function CalendarMonth({ busy, from, to, children }: Props) {
  const { locale, timeZone } = useViewerZone();
  const today = dayKey(new Date(from), timeZone);
  const last = dayKey(new Date(Date.parse(to) - 1), timeZone);
  // Only the months the range touches have data. The last one is usually partial.
  const months: string[] = [];
  for (let key = `${today.slice(0, 7)}-01`; key <= last; key = addDays(key, 32).slice(0, 8) + "01") months.push(key.slice(0, 7));
  const [monthIndex, setMonthIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? today;

  const byDay = useMemo(() => {
    const blocks = busy.map((b) => ({ kind: b.kind, start: Date.parse(b.start), end: Date.parse(b.end) }));
    const map = new Map<string, { start: number; end: number; slices: Slice[] }>();
    for (let key = today; key <= last; key = addDays(key, 1)) {
      const start = zonedTime(key, 0, timeZone);
      const end = zonedTime(addDays(key, 1), 0, timeZone);
      const slices = blocks
        .filter((b) => b.start < end && b.end > start)
        .map((b) => ({ kind: b.kind, start: b.start, end: b.end, startsBefore: b.start <= start, endsAfter: b.end >= end }));
      map.set(key, { start, end, slices });
    }
    return map;
  }, [busy, today, last, timeZone]);

  const fmt = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
      day: new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }),
      time: new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }),
    }),
    [locale, timeZone],
  );

  // "9 am" rather than "9:00 am", in whatever form the viewer's language uses.
  // Node and browsers disagree on which space goes before "am" (some ICU
  // versions use a narrow no-break space), which breaks hydration, so every
  // space becomes a plain one.
  const clock = (ms: number) => {
    const parts = fmt.time.formatToParts(new Date(ms));
    const i = parts.findIndex((p) => p.type === "minute");
    const kept = i < 0 || parts[i].value !== "00" ? parts : parts.filter((_, j) => j !== i && !(j === i - 1 && parts[j].type === "literal"));
    return kept
      .map((p) => p.value)
      .join("")
      .replace(/\s/g, " ");
  };
  const span = (s: Slice, joiner: string) => {
    if (s.startsBefore && s.endsAfter) return "All day";
    if (s.startsBefore) return `Until ${clock(s.end)}`;
    if (s.endsAfter) return `From ${clock(s.start)}`;
    return `${clock(s.start)}${joiner}${clock(s.end)}`;
  };

  const index = Math.min(monthIndex, months.length - 1);
  const month = months[index];
  const first = `${month}-01`;
  const firstDate = keyToUtc(first);
  // getUTCDay() counts from Sunday; weeks here start on Monday.
  const lead = (firstDate.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(firstDate.getUTCFullYear(), firstDate.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + daysInMonth) / 7) * 7 }, (_, i) => addDays(first, i - lead));

  const heading = (key: string) =>
    key === today ? "Today" : key === addDays(today, 1) ? "Tomorrow" : fmt.day.format(keyToUtc(key));
  const day = byDay.get(selected);
  const slices = day?.slices ?? [];

  // Gaps of half an hour or more between 9am and 10pm. Busy times outside those hours
  // still show in the list above.
  const freeText = (() => {
    if (!day) return "";
    const gaps: [number, number][] = [];
    const opens = zonedTime(selected, FREE_FROM_MINUTE, timeZone);
    const closes = zonedTime(selected, FREE_TO_MINUTE, timeZone);
    let cursor = opens;
    for (const s of [...slices].sort((a, b) => a.start - b.start)) {
      const until = Math.min(s.start, closes);
      if (until - cursor >= FREE_MIN_MINUTES * 60_000) gaps.push([cursor, until]);
      cursor = Math.max(cursor, s.end);
    }
    if (closes - cursor >= FREE_MIN_MINUTES * 60_000) gaps.push([cursor, closes]);
    if (gaps.length === 0) return `No free time between ${clock(opens)} and ${clock(closes)}.`;
    const parts = gaps.map(([s, e]) => `${clock(s)} to ${clock(e)}`);
    return `Free ${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0]}.`;
  })();

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
      <section aria-label="Month" className="surface min-w-0 rounded-2xl bg-card p-3 text-card-foreground shadow-[0_6px_0_var(--card-shadow)] md:p-4">
        <div className="mb-2 flex items-center justify-between gap-1">
          <Button
            variant="outline"
            size="sm"
            aria-label="Previous month"
            disabled={index === 0}
            onClick={() => setMonthIndex(index - 1)}
          >
            Prev
          </Button>
          <h2 className="sr-only" aria-live="polite">
            {fmt.month.format(firstDate)}
          </h2>
          <select
            aria-label="Month"
            value={month}
            onChange={(e) => setMonthIndex(months.indexOf(e.target.value))}
            className="h-10 min-w-0 cursor-pointer rounded-4xl bg-card px-1 text-center font-hand text-base leading-none text-card-foreground min-[360px]:text-xl sm:px-2 sm:text-2xl outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring md:text-3xl"
          >
            {months.map((m) => (
              <option key={m} value={m} className="font-sans text-base">
                {fmt.month.format(keyToUtc(`${m}-01`))}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            aria-label="Next month"
            disabled={index === months.length - 1}
            onClick={() => setMonthIndex(index + 1)}
          >
            Next
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} aria-hidden="true" className="py-1 text-[11px] font-extrabold text-muted-foreground">
              {fmt.weekday.format(keyToUtc(addDays(A_MONDAY, i)))}
            </span>
          ))}
          {cells.map((key) => {
            const inMonth = key.slice(0, 7) === month;
            const list = byDay.get(key)?.slices ?? [];
            const dayNumber = Number(key.slice(8));
            if (!inMonth) return <span key={key} aria-hidden="true" />;
            if (!byDay.has(key)) {
              return (
                <span
                  key={key}
                  className="flex min-h-12 min-w-0 flex-col items-center rounded-xl p-1 text-sm font-bold text-muted-foreground/45 lg:min-h-25 lg:items-start lg:px-1.5"
                >
                  {dayNumber}
                </span>
              );
            }
            const label = `${fmt.day.format(keyToUtc(key))}, ${
              list.length ? list.map((s) => `${KIND_LABEL[s.kind]} ${span(s, " to ")}`).join(", ") : "free"
            }`;
            return (
              <button
                key={key}
                type="button"
                aria-label={label}
                aria-pressed={key === selected}
                onClick={() => setPicked(key)}
                className={cn(
                  "flex min-h-12 min-w-0 flex-col items-center gap-1 rounded-xl p-1 text-sm font-extrabold outline-none transition-colors hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring lg:min-h-25 lg:items-stretch lg:px-1.5 lg:text-left",
                  key === today && "bg-secondary",
                  key === selected && "bg-accent text-accent-foreground hover:bg-accent",
                )}
              >
                <span aria-hidden="true">{dayNumber}</span>
                <span aria-hidden="true" className="flex gap-0.5 lg:hidden">
                  {list.slice(0, 3).map((s) => (
                    <span key={`${s.kind}${s.start}`} className={cn("h-1.5 w-2.5 rounded-sm", KIND_CLASS[s.kind])} />
                  ))}
                </span>
                {list.slice(0, 2).map((s) => (
                  <span
                    key={`${s.kind}${s.start}`}
                    aria-hidden="true"
                    className={cn(
                      "hidden rounded-md px-1.5 py-0.5 text-[11px] leading-3.5 font-bold wrap-anywhere lg:block",
                      KIND_CLASS[s.kind],
                    )}
                  >
                    <span className="block text-[10px] font-black tracking-wide uppercase">{KIND_LABEL[s.kind]}</span>
                    {span(s, "-")}
                  </span>
                ))}
                {list.length > 2 && (
                  <span aria-hidden="true" className="hidden px-1.5 text-[11px] font-bold text-muted-foreground lg:block">
                    +{list.length - 2} more
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <ul aria-label="Key" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold">
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("h-3 w-4 rounded", KIND_CLASS.busy)} />
            Busy (Google)
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("h-3 w-4 rounded", KIND_CLASS.work)} />
            Work
          </li>
        </ul>
      </section>

      <section aria-label="Selected day" className="flex min-w-0 flex-col gap-2">
        <h2 className="flex items-baseline gap-2 px-1">
          <span className="font-hand text-3xl leading-none">{heading(selected)}</span>
          {(selected === today || selected === addDays(today, 1)) && (
            <span className="text-sm text-white/85">{fmt.day.format(keyToUtc(selected))}</span>
          )}
        </h2>
        <div className="surface rounded-2xl bg-card text-card-foreground shadow-[0_6px_0_var(--card-shadow)]">
          <ol>
            {slices.map((s) => (
              <li key={`${s.kind}${s.start}`} className="flex items-center gap-3 border-b border-border px-4 py-3">
                <span
                  className={cn(
                    "inline-flex h-6 min-w-13 shrink-0 items-center justify-center rounded-lg px-2 text-xs font-extrabold",
                    KIND_CLASS[s.kind],
                  )}
                >
                  {KIND_LABEL[s.kind]}
                </span>
                <span className="font-extrabold">{span(s, " to ")}</span>
              </li>
            ))}
          </ol>
          <p className="px-4 py-3 text-sm text-muted-foreground">{freeText}</p>
        </div>
        {children}
      </section>
    </div>
  );
}
