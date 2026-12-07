"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { addDays, CALENDAR_MAX_EVENTS, dayKey, eventDays, keyToUtc, type CalendarEvent } from "@/lib/calendar";
import { cn } from "@/lib/utils";

const noop = () => () => {};
// A Sunday, to name the weekday columns in the viewer's language.
const A_SUNDAY = "2023-01-01";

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

type Props = { events: CalendarEvent[]; from: string; to: string; truncated: boolean };

export function CalendarMonth({ events, from, to, truncated }: Props) {
  const { locale, timeZone } = useViewerZone();
  const today = dayKey(new Date(from), timeZone);
  const last = dayKey(new Date(Date.parse(to) - 1), timeZone);
  // The 30 days can cross into the next month, and only those months have data.
  const months = today.slice(0, 7) === last.slice(0, 7) ? [today.slice(0, 7)] : [today.slice(0, 7), last.slice(0, 7)];
  const [monthIndex, setMonthIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? today;

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      for (const day of eventDays(event, timeZone)) {
        const list = map.get(day);
        if (list) list.push(event);
        else map.set(day, [event]);
      }
    }
    return map;
  }, [events, timeZone]);

  const fmt = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
      day: new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }),
      shortDay: new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone }),
      time: new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }),
    }),
    [locale, timeZone],
  );

  const month = months[Math.min(monthIndex, months.length - 1)];
  const first = `${month}-01`;
  const firstDate = keyToUtc(first);
  const lead = firstDate.getUTCDay();
  const daysInMonth = new Date(Date.UTC(firstDate.getUTCFullYear(), firstDate.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + daysInMonth) / 7) * 7 }, (_, i) => addDays(first, i - lead));

  const when = (e: CalendarEvent) => {
    if (e.allDay) return "All day";
    const start = new Date(e.start);
    const end = new Date(e.end);
    if (dayKey(start, timeZone) === dayKey(new Date(end.getTime() - 1), timeZone)) {
      return `${fmt.time.format(start)} to ${fmt.time.format(end)}`;
    }
    return `${fmt.shortDay.format(start)}, ${fmt.time.format(start)} to ${fmt.shortDay.format(end)}, ${fmt.time.format(end)}`;
  };
  const heading = (key: string) =>
    key === today ? "Today" : key === addDays(today, 1) ? "Tomorrow" : fmt.day.format(keyToUtc(key));
  const dayEvents = byDay.get(selected) ?? [];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <section aria-label="Month" className="surface rounded-2xl bg-card p-3 text-card-foreground shadow-[0_6px_0_var(--card-shadow)] md:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-label="Previous month"
            disabled={monthIndex === 0}
            onClick={() => setMonthIndex(0)}
          >
            Prev
          </Button>
          <h2 className="font-hand text-2xl leading-none md:text-3xl" aria-live="polite">
            {fmt.month.format(firstDate)}
          </h2>
          <Button
            variant="outline"
            size="sm"
            aria-label="Next month"
            disabled={monthIndex >= months.length - 1}
            onClick={() => setMonthIndex(1)}
          >
            Next
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} aria-hidden="true" className="py-1 text-[11px] font-extrabold text-muted-foreground">
              {fmt.weekday.format(keyToUtc(addDays(A_SUNDAY, i)))}
            </span>
          ))}
          {cells.map((key) => {
            const inMonth = key.slice(0, 7) === month;
            const inRange = key >= today && key <= last;
            const list = byDay.get(key) ?? [];
            const label = `${fmt.day.format(keyToUtc(key))}, ${list.length ? `${list.length} event${list.length > 1 ? "s" : ""}` : "nothing on"}`;
            const dayNumber = Number(key.slice(8));
            if (!inMonth) return <span key={key} aria-hidden="true" />;
            if (!inRange) {
              return (
                <span
                  key={key}
                  className="flex min-h-11 flex-col items-center rounded-xl p-1 text-sm font-bold text-muted-foreground/45 md:min-h-21 md:items-start md:px-1.5"
                >
                  {dayNumber}
                </span>
              );
            }
            return (
              <button
                key={key}
                type="button"
                aria-label={label}
                aria-pressed={key === selected}
                onClick={() => setPicked(key)}
                className={cn(
                  "flex min-h-11 min-w-0 flex-col items-center gap-0.5 rounded-xl p-1 text-sm font-extrabold outline-none transition-colors hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring md:min-h-21 md:items-stretch md:px-1.5 md:text-left",
                  key === today && "bg-secondary",
                  key === selected && "bg-accent text-accent-foreground hover:bg-accent",
                )}
              >
                <span aria-hidden="true">{dayNumber}</span>
                <span aria-hidden="true" className="flex gap-0.5 md:hidden">
                  {list.slice(0, 3).map((e) => (
                    <span key={e.id} className="size-1.5 rounded-full bg-primary" />
                  ))}
                </span>
                {list.slice(0, 2).map((e) => (
                  <span
                    key={e.id}
                    aria-hidden="true"
                    className={cn(
                      "hidden truncate rounded-md px-1.5 text-[11px] font-bold md:block",
                      key === selected ? "bg-white" : "bg-secondary",
                    )}
                  >
                    {e.allDay ? "" : `${fmt.time.format(new Date(e.start))} `}
                    {e.title}
                  </span>
                ))}
                {list.length > 2 && (
                  <span aria-hidden="true" className="hidden px-1.5 text-[11px] font-bold text-muted-foreground md:block">
                    +{list.length - 2} more
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {truncated && (
          <p className="mt-2 text-xs text-muted-foreground">
            Showing your first {CALENDAR_MAX_EVENTS} events. Open Google Calendar for the rest.
          </p>
        )}
      </section>

      <section aria-label="Selected day" className="flex flex-col gap-2">
        <h2 className="flex items-baseline gap-2 px-1">
          <span className="font-hand text-3xl leading-none">{heading(selected)}</span>
          {(selected === today || selected === addDays(today, 1)) && (
            <span className="text-sm text-white/85">{fmt.day.format(keyToUtc(selected))}</span>
          )}
        </h2>
        <div className="surface rounded-2xl bg-card text-card-foreground shadow-[0_6px_0_var(--card-shadow)]">
          {dayEvents.length === 0 ? (
            <p className="px-4 py-4 text-muted-foreground">Nothing on this day.</p>
          ) : (
            <ol>
              {dayEvents.map((e) => (
                <li key={e.id} className="border-b border-border px-4 py-3 last:border-b-0">
                  <p className="text-sm font-extrabold">{when(e)}</p>
                  {e.link ? (
                    <a
                      href={e.link}
                      target="_blank"
                      rel="noreferrer"
                      className="font-extrabold underline-offset-2 hover:underline"
                    >
                      {e.title}
                    </a>
                  ) : (
                    <p className="font-extrabold">{e.title}</p>
                  )}
                  {e.location && <p className="text-sm break-words text-muted-foreground">{e.location}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
