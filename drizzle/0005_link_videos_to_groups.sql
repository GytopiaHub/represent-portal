ALTER TABLE "group_members" ADD COLUMN "wiki_title" text;--> statement-breakpoint
ALTER TABLE "group_members" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "groups" ADD COLUMN "wiki_title" text;--> statement-breakpoint
ALTER TABLE "youtube_videos" ADD COLUMN "group_id" integer;--> statement-breakpoint
ALTER TABLE "youtube_videos" ADD CONSTRAINT "youtube_videos_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "youtube_videos_group_id_idx" ON "youtube_videos" USING btree ("group_id");--> statement-breakpoint
ALTER TABLE "groups" ADD CONSTRAINT "groups_wiki_title_unique" UNIQUE("wiki_title");