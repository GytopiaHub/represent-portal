"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { refresh } from "next/cache";
import { calendarSettings, calendarSources, db, workBlocks } from "@/db";
import { MAX_CALENDARS, parseWorkSchedule } from "@/lib/calendar";
import { requireUser } from "@/server/auth/session";
import { getGoogleAccess, listCalendars } from "./google";

export type SaveResult = { ok: true } | { ok: false; message: string };

// calendarIds is null when the member hasn't connected Google, so the picker
// wasn't shown and the stored choice is left alone.
export type CalendarSettingsInput = { calendarIds: string[] | null; work: unknown };

// Server actions are reachable by direct POST, so this checks the caller and
// every value itself rather than trusting the form.
export async function saveCalendarSettings(input: CalendarSettingsInput): Promise<SaveResult> {
  const user = await requireUser();
  const work = parseWorkSchedule(input?.work);
  if (typeof work === "string") return { ok: false, message: work };

  const raw = input?.calendarIds;
  let ids: string[] | null = null;
  if (raw !== null) {
    if (!Array.isArray(raw) || !raw.every((id) => typeof id === "string" && id.length > 0 && id.length <= 512)) {
      return { ok: false, message: "That calendar choice didn't make sense. Refresh and try again." };
    }
    ids = [...new Set(raw as string[])];
    if (ids.length > MAX_CALENDARS) return { ok: false, message: `Pick at most ${MAX_CALENDARS} calendars.` };
    if (ids.length > 0) {
      // Only calendars in the member's own list can be saved.
      const access = await getGoogleAccess(await headers());
      if (access.status !== "ok") return { ok: false, message: "Reconnect Google Calendar, then try again." };
      let known: Set<string>;
      try {
        known = new Set((await listCalendars(access.token)).map((c) => c.id));
      } catch (error) {
        console.error(error instanceof Error ? error.message : "Google Calendar request failed");
        return { ok: false, message: "Google didn't answer. Try again in a minute." };
      }
      if (!ids.every((id) => known.has(id))) {
        return { ok: false, message: "One of those calendars isn't in your Google account any more. Refresh and try again." };
      }
    }
  }

  await db.transaction(async (tx) => {
    const values = { workEnabled: work.enabled, timeZone: work.timeZone, ...(ids !== null && { calendarsChosen: true }) };
    await tx
      .insert(calendarSettings)
      .values({ userId: user.id, ...values })
      .onConflictDoUpdate({ target: calendarSettings.userId, set: values });
    if (ids !== null) {
      await tx.delete(calendarSources).where(eq(calendarSources.userId, user.id));
      if (ids.length) await tx.insert(calendarSources).values(ids.map((calendarId) => ({ userId: user.id, calendarId })));
    }
    await tx.delete(workBlocks).where(eq(workBlocks.userId, user.id));
    if (work.blocks.length) {
      await tx.insert(workBlocks).values(
        work.blocks.map((b, position) => ({
          userId: user.id,
          days: b.days,
          startMinute: b.start,
          endMinute: b.end,
          position,
        })),
      );
    }
  });
  refresh();
  return { ok: true };
}
