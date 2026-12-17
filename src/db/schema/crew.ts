import { relations } from "drizzle-orm";
import { index, integer, pgEnum, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
// Relative, not "@/lib", so drizzle-kit can load this file without tsconfig paths.
import { CREW_LISTS } from "../../lib/crew";
import { user } from "./auth";

export const crewList = pgEnum("crew_list", CREW_LISTS);

// Everyone credited on the channel, one row per Instagram name (SRS 6.5).
// Real people, so rows only ever come from the members page or
// scripts/import-crew.ts, never from files in this repo (SEC-4).
export const crew = pgTable("crew", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  // Lowercase, without the @. Null when they have none.
  instagram: text("instagram").unique(),
  list: crewList("list").notNull().default("past"),
  userId: text("user_id")
    .unique()
    .references(() => user.id, { onDelete: "set null" }),
  // The Google email allowed to claim this row. All three are cleared once it does.
  inviteEmail: text("invite_email").unique(),
  inviteToken: text("invite_token").unique(),
  // Null with an email set means the import reserved it, which never expires.
  inviteExpiresAt: timestamp("invite_expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// Old and misspelled Instagram names that video credits still use for someone.
// A handle that is someone's current one always wins over a row here.
export const crewHandles = pgTable(
  "crew_handles",
  {
    // Lowercase, without the @.
    handle: text("handle").primaryKey(),
    crewId: integer("crew_id")
      .notNull()
      .references(() => crew.id, { onDelete: "cascade" }),
  },
  (t) => [index("crew_handles_crew_id_idx").on(t.crewId)],
);

export const crewRelations = relations(crew, ({ one }) => ({
  user: one(user, { fields: [crew.userId], references: [user.id] }),
}));
