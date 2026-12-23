-- The table only holds groups the crew has covered, and ENHYPEN hasn't been. Its
-- members go with it. Skipped if a cover has been linked to it since.
DELETE FROM "groups"
WHERE "slug" = 'enhypen'
  AND NOT EXISTS (SELECT 1 FROM "youtube_videos" WHERE "youtube_videos"."group_id" = "groups"."id");
