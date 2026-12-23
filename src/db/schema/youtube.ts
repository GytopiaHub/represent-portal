import { bigint, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { groups } from "./groups";

// Copy of the crew's YouTube channel, rewritten once a day by
// src/server/youtube/sync.ts (SRS 6.1). Nothing else writes here.

// One row: the channel in YOUTUBE_CHANNEL_HANDLE.
export const youtubeChannel = pgTable("youtube_channel", {
  // YouTube's channel ID.
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  handle: text("handle").notNull(),
  // 0 when the channel hides it.
  subscribers: integer("subscribers").notNull(),
  views: bigint("views", { mode: "number" }).notNull(),
  syncedAt: timestamp("synced_at").notNull(),
});

// Official covers only (src/lib/covers.ts). The rule also runs on read, so a
// new extra tag hides its videos before the next sync deletes them.
export const youtubeVideos = pgTable(
  "youtube_videos",
  {
    // YouTube's video ID.
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    // URL only, never the image.
    thumbnail: text("thumbnail").notNull(),
    publishedAt: timestamp("published_at").notNull(),
    durationSeconds: integer("duration_seconds").notNull(),
    views: bigint("views", { mode: "number" }).notNull(),
    likes: integer("likes").notNull(),
    comments: integer("comments").notNull(),
    // Worked out from the title by the sync (src/lib/groups.ts). Null when no
    // group was found.
    groupId: integer("group_id").references(() => groups.id, { onDelete: "set null" }),
  },
  (t) => [index("youtube_videos_group_id_idx").on(t.groupId)],
);

// Who did what in each video, read from its description. Links to the crew are
// worked out on read (src/lib/credits.ts), so fixing a handle on /members
// applies at once and a sync can replace these rows freely.
export const youtubeCredits = pgTable(
  "youtube_credits",
  {
    id: serial("id").primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => youtubeVideos.id, { onDelete: "cascade" }),
    // As written in the description.
    name: text("name").notNull(),
    // Lowercase, without the @. Null when the description gives none.
    handle: text("handle"),
    role: text("role").notNull(),
    character: text("character"),
    // Order in the description.
    position: integer("position").notNull(),
  },
  (t) => [index("youtube_credits_video_id_idx").on(t.videoId)],
);
