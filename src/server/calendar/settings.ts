import "server-only";
import { asc, eq } from "drizzle-orm";
import { calendarSettings, calendarSources, db, workBlocks } from "@/db";
import { DEFAULT_TIME_ZONE, type WorkSchedule } from "@/lib/calendar";

export type StoredSettings = { work: WorkSchedule; calendarsChosen: boolean; calendarIds: string[] };

export async function loadSettings(userId: string): Promise<StoredSettings> {
  const [settings, sources, blocks] = await Promise.all([
    db.select().from(calendarSettings).where(eq(calendarSettings.userId, userId)),
    db.select({ id: calendarSources.calendarId }).from(calendarSources).where(eq(calendarSources.userId, userId)),
    db.select().from(workBlocks).where(eq(workBlocks.userId, userId)).orderBy(asc(workBlocks.position)),
  ]);
  const row = settings[0];
  return {
    work: {
      enabled: row?.workEnabled ?? false,
      timeZone: row?.timeZone ?? DEFAULT_TIME_ZONE,
      blocks: blocks.map((b) => ({ days: b.days, start: b.startMinute, end: b.endMinute })),
    },
    calendarsChosen: row?.calendarsChosen ?? false,
    calendarIds: sources.map((s) => s.id),
  };
}
