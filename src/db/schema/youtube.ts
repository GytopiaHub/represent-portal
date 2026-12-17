import { bigint, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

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

// Every public upload, extras included. The official cover rule runs on read,
// so a new extra tag applies without waiting for a sync.
export const youtubeVideos = pgTable("youtube_videos", {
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
});
