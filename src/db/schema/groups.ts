import { relations } from "drizzle-orm";
import { boolean, integer, pgEnum, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import { GROUP_TYPES } from "../../lib/groups";

export const groupType = pgEnum("group_type", GROUP_TYPES);

// K-pop groups the crew has covered (SRS 6.2). Names and order here are typed by
// hand and are the master copy: the video sync adds groups and members and hides
// leavers, but never renames or reorders. Public artist data only (SRS SEC-4).
export const groups = pgTable("groups", {
  id: serial("id").primaryKey(),
  // Stable key for URLs, so the display name can change.
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  // Typed by hand like the name. The sync only fills it in when it's empty, and
  // leaves it empty when the wiki doesn't say.
  type: groupType("type"),
  // The group's page on the K-pop Wiki, filled in by the sync.
  wikiTitle: text("wiki_title").unique(),
});

export const groupMembers = pgTable(
  "group_members",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // Official line order, which is the order the allocation list pre-fills in.
    position: integer("position").notNull(),
    // Their page on the K-pop Wiki, filled in by the sync. Finds their photo.
    wikiTitle: text("wiki_title"),
    // False once they leave. Kept so they get their name and place back if they
    // return, or if the wiki was wrong.
    active: boolean("active").notNull().default(true),
  },
  (t) => [unique().on(t.groupId, t.name), unique().on(t.groupId, t.position)],
);

export const groupsRelations = relations(groups, ({ many }) => ({
  members: many(groupMembers),
}));

export const groupMembersRelations = relations(groupMembers, ({ one }) => ({
  group: one(groups, { fields: [groupMembers.groupId], references: [groups.id] }),
}));
