CREATE TABLE "crew_handles" (
	"handle" text PRIMARY KEY NOT NULL,
	"crew_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "youtube_credits" (
	"id" serial PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"name" text NOT NULL,
	"handle" text,
	"role" text NOT NULL,
	"character" text,
	"position" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "crew_handles" ADD CONSTRAINT "crew_handles_crew_id_crew_id_fk" FOREIGN KEY ("crew_id") REFERENCES "public"."crew"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "youtube_credits" ADD CONSTRAINT "youtube_credits_video_id_youtube_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."youtube_videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "crew_handles_crew_id_idx" ON "crew_handles" USING btree ("crew_id");--> statement-breakpoint
CREATE INDEX "youtube_credits_video_id_idx" ON "youtube_credits" USING btree ("video_id");