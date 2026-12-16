CREATE TYPE "public"."crew_list" AS ENUM('members', 'past');--> statement-breakpoint
CREATE TABLE "crew" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"instagram" text,
	"list" "crew_list" DEFAULT 'past' NOT NULL,
	"user_id" text,
	"invite_email" text,
	"invite_token" text,
	"invite_expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "crew_instagram_unique" UNIQUE("instagram"),
	CONSTRAINT "crew_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "crew_invite_email_unique" UNIQUE("invite_email"),
	CONSTRAINT "crew_invite_token_unique" UNIQUE("invite_token")
);
--> statement-breakpoint
ALTER TABLE "crew" ADD CONSTRAINT "crew_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;