import { boolean, index, pgTable, primaryKey, serial, smallint, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";

// Calendar choices and work hours (SRS 6.6). Events and busy times are never
// stored: they're read from Google on every visit.

export const calendarSettings = pgTable("calendar_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  workEnabled: boolean("work_enabled").notNull().default(false),
  // IANA zone the work hours are in, taken from the browser on save.
  timeZone: text("time_zone").notNull().default("Asia/Singapore"),
  // False until the member saves the calendar picker. Until then only their
  // primary calendar counts; after it, an empty choice means none.
  calendarsChosen: boolean("calendars_chosen").notNull().default(false),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// Google calendar IDs. The primary calendar's ID is the member's email, so
// these are personal data and go when the account does.
export const calendarSources = pgTable(
  "calendar_sources",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    calendarId: text("calendar_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.calendarId] })],
);

export const workBlocks = pgTable(
  "work_blocks",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Weekdays, 0 (Sunday) to 6.
    days: smallint("days").array().notNull(),
    // Minutes from midnight. An end at or before the start runs past midnight.
    startMinute: smallint("start_minute").notNull(),
    endMinute: smallint("end_minute").notNull(),
    // Keeps the member's own order in the form.
    position: smallint("position").notNull(),
  },
  (t) => [index("work_blocks_user_id_idx").on(t.userId)],
);
