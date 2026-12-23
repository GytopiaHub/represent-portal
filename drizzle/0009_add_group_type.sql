CREATE TYPE "public"."group_type" AS ENUM('boy', 'girl', 'coed', 'genderless');--> statement-breakpoint
ALTER TABLE "groups" ADD COLUMN "type" "group_type";