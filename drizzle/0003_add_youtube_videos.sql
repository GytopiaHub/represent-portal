CREATE TABLE "youtube_channel" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"handle" text NOT NULL,
	"subscribers" integer NOT NULL,
	"views" bigint NOT NULL,
	"synced_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "youtube_videos" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"thumbnail" text NOT NULL,
	"published_at" timestamp NOT NULL,
	"duration_seconds" integer NOT NULL,
	"views" bigint NOT NULL,
	"likes" integer NOT NULL,
	"comments" integer NOT NULL
);
