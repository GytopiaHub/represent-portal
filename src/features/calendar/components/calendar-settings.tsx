"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useState, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  MAX_CALENDARS,
  MAX_WORK_BLOCKS,
  parseClock,
  toClock,
  type GoogleState,
  type WorkBlock,
  type WorkSchedule,
} from "@/lib/calendar";
import { cn } from "@/lib/utils";
import { saveCalendarSettings } from "@/server/calendar/actions";

const noop = () => () => {};
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// Saved days count from Sunday (0), but weeks are shown from Monday.
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const NEW_BLOCK = { days: [1, 2, 3, 4, 5], start: "09:00", end: "18:00" };

const TIME_STEP_MINUTES = 15;
const TIMES = Array.from({ length: (24 * 60) / TIME_STEP_MINUTES }, (_, i) => toClock(i * TIME_STEP_MINUTES));
const TIME_CLASS = "h-11 rounded-xl border-2 border-border bg-white";

// Times saved before the list existed can fall between steps, so the saved one is kept.
function timeItems(current: string) {
  const times = TIMES.includes(current) ? TIMES : [...TIMES, current].sort();
  return times.map((value) => {
    const [h, m] = value.split(":");
    return { value, label: `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? "am" : "pm"}` };
  });
}

type Draft = { key: number; days: number[]; start: string; end: string };

type Props = { google: GoogleState; work: WorkSchedule };

export function CalendarSettings({ google, work }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        render={<Button variant="outline" className="h-11 self-start border-2 border-white bg-white px-5 font-extrabold text-ink hover:bg-secondary" />}
      >
        Calendars and work hours
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-[#0b223b]/55 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          className={cn(
            "surface fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-card px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-card-foreground outline-none transition-transform data-ending-style:translate-y-full data-starting-style:translate-y-full",
            "md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-105 md:rounded-l-3xl md:rounded-tr-none md:px-6 md:pt-6 md:data-ending-style:translate-x-full md:data-ending-style:translate-y-0 md:data-starting-style:translate-x-full md:data-starting-style:translate-y-0",
          )}
        >
          <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-input md:hidden" />
          {/* Mounted only while open, so each opening starts from what's saved. */}
          <SettingsForm google={google} work={work} onDone={() => setOpen(false)} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SettingsForm({ google, work, onDone }: Props & { onDone: () => void }) {
  const connected = google.status === "connected";
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(connected ? google.chosen : []));
  const [enabled, setEnabled] = useState(work.enabled);
  const [blocks, setBlocks] = useState<Draft[]>(() =>
    work.blocks.length
      ? work.blocks.map((b, key) => ({ key, days: b.days, start: toClock(b.start), end: toClock(b.end) }))
      : [{ key: 0, ...NEW_BLOCK }],
  );
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Work hours are saved in the zone of the browser that saves them.
  const browserZone = useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => work.timeZone);

  const update = (key: number, change: Partial<Draft>) =>
    setBlocks((all) => all.map((b) => (b.key === key ? { ...b, ...change } : b)));

  const save = () => {
    setMessage(null);
    const parsed: WorkBlock[] = [];
    for (const b of blocks) {
      const start = parseClock(b.start);
      const end = parseClock(b.end);
      if (b.days.length === 0) return setMessage("Pick at least one day for each work time.");
      if (start === null || end === null) return setMessage("Fill in a start and end time for each work time.");
      if (start === end) return setMessage("A work time can't start and end at the same time.");
      parsed.push({ days: b.days, start, end });
    }
    startTransition(async () => {
      const result = await saveCalendarSettings({
        calendarIds: connected ? [...chosen] : null,
        work: { enabled, timeZone: browserZone, blocks: parsed },
      });
      if (result.ok) onDone();
      else setMessage(result.message);
    });
  };

  return (
    <form
      className="flex flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <Dialog.Title className="font-hand text-3xl leading-none">Settings</Dialog.Title>
        <Dialog.Close render={<Button type="button" variant="outline" size="sm" className="h-9 px-4 font-bold" />}>
          Close
        </Dialog.Close>
      </div>

      <fieldset className="flex flex-col gap-2 border-b border-border py-4">
        <legend className="float-left font-hand text-2xl leading-none">Calendars</legend>
        <p className="clear-left pt-1 text-sm text-muted-foreground">
          {connected
            ? "Busy time from the ticked calendars shows up here. RepresENT never sees what the events are."
            : "Connect Google Calendar on the page to choose which calendars count."}
        </p>
        {connected && (
          <p className="text-sm text-muted-foreground">
            Events marked Free in Google don&apos;t count. All-day events often start as Free, so change them to Busy if
            they should show.
          </p>
        )}
        {connected &&
          google.calendars.map((c) => {
            const on = chosen.has(c.id);
            const full = !on && chosen.size >= MAX_CALENDARS;
            return (
              <label key={c.id} className={cn("flex min-h-11 items-center gap-3", full && "opacity-50")}>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={full}
                  onChange={() =>
                    setChosen((prev) => {
                      const next = new Set(prev);
                      if (next.has(c.id)) next.delete(c.id);
                      else next.add(c.id);
                      return next;
                    })
                  }
                  className="size-5 shrink-0 accent-ink"
                />
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full bg-muted-foreground"
                  style={c.color ? { backgroundColor: c.color } : undefined}
                />
                <span className="min-w-0">
                  <span className="block font-extrabold break-words">{c.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {[
                      c.primary ? "Your main calendar" : c.shared ? "Shared with you" : null,
                      google.unreadable.includes(c.id) ? "Google didn't share its busy times" : null,
                    ]
                      .filter(Boolean)
                      .join(". ")}
                  </span>
                </span>
              </label>
            );
          })}
      </fieldset>

      <fieldset className="flex flex-col gap-3 py-4">
        <legend className="sr-only">Work hours</legend>
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p aria-hidden="true" className="font-hand text-2xl leading-none">
              Work hours
            </p>
            <p id="work-hint" className="pt-1 text-sm text-muted-foreground">
              Counted as busy, even when your Google calendar is empty.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="I'm working"
            aria-describedby="work-hint"
            onClick={() => setEnabled((v) => !v)}
            className={cn(
              "relative mt-1 h-7 w-12 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
              enabled ? "bg-primary" : "bg-[#b9c6df]",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-[3px] left-[3px] size-[22px] rounded-full bg-white shadow transition-transform",
                enabled && "translate-x-5",
              )}
            />
          </button>
        </div>

        <ol className={cn("flex flex-col gap-3", !enabled && "opacity-60")}>
          {blocks.map((b, i) => (
            <li key={b.key} className="flex flex-col gap-3 rounded-2xl border-2 border-border p-3">
              <div role="group" aria-label={`Days for work time ${i + 1}`} className="flex flex-wrap gap-1.5">
                {WEEK.map((d) => {
                  const name = DAY_NAMES[d];
                  const on = b.days.includes(d);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={on}
                      aria-label={name}
                      onClick={() => update(b.key, { days: on ? b.days.filter((x) => x !== d) : [...b.days, d].sort() })}
                      className={cn(
                        "grid size-10 place-items-center rounded-full border-2 text-sm font-extrabold outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                        on ? "border-ink bg-ink text-white" : "border-border text-muted-foreground",
                      )}
                    >
                      {name[0]}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2 font-bold">
                <Select
                  aria-label={`Start time for work time ${i + 1}`}
                  value={b.start}
                  onValueChange={(start) => update(b.key, { start })}
                  items={timeItems(b.start)}
                  className={TIME_CLASS}
                />
                <span aria-hidden="true">to</span>
                <Select
                  aria-label={`End time for work time ${i + 1}`}
                  value={b.end}
                  onValueChange={(end) => update(b.key, { end })}
                  items={timeItems(b.end)}
                  className={TIME_CLASS}
                />
                <Button
                  type="button"
                  variant="link"
                  className="ml-auto h-11 px-1 font-extrabold"
                  aria-label={`Remove work time ${i + 1}`}
                  onClick={() => setBlocks((all) => all.filter((x) => x.key !== b.key))}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ol>
        {blocks.length < MAX_WORK_BLOCKS && (
          <Button
            type="button"
            variant="link"
            className="h-11 self-start px-0 font-extrabold"
            onClick={() =>
              setBlocks((all) => [...all, { key: Math.max(-1, ...all.map((x) => x.key)) + 1, ...NEW_BLOCK }])
            }
          >
            Add another time
          </Button>
        )}
        <p className="text-xs text-muted-foreground">
          If the end is earlier than the start, it runs past midnight. Times are in your time zone ({browserZone}).
        </p>
      </fieldset>

      {message && (
        <p role="alert" className="mb-3 rounded-xl border border-destructive px-3 py-2 text-sm font-semibold text-destructive">
          {message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="h-11 self-start px-6 font-extrabold">
        {pending ? "Saving..." : "Save"}
      </Button>
    </form>
  );
}
