-- Member names in the dashboard's format: capitals, no spaces or punctuation.
-- First the ones where the dashboard leaves out a surname, or uses another name.
UPDATE "group_members" SET "name" = short.name
FROM (
  VALUES
    ('le-sserafim', 'Kim Chaewon', 'CHAEWON'),
    ('le-sserafim', 'Huh Yunjin', 'YUNJIN'),
    ('le-sserafim', 'Hong Eunchae', 'EUNCHAE'),
    ('ive', 'An Yujin', 'YUJIN'),
    ('ive', 'Jang Wonyoung', 'WONYOUNG'),
    ('izna', 'Bang Jeemin', 'JEEMIN'),
    ('izna', 'Yoon Jiyoon', 'JIYOON'),
    ('izna', 'Choi Jungeun', 'JUNGEUN'),
    ('izna', 'Jeong Saebi', 'SAEBI'),
    ('izna', 'Ryu Sarang', 'SARANG'),
    ('zerobaseone', 'Sung Hanbin', 'HANBIN'),
    ('zerobaseone', 'Kim Jiwoong', 'JIWOONG'),
    ('zerobaseone', 'Seok Matthew', 'MATTHEW'),
    ('zerobaseone', 'Kim Taerae', 'TAERAE'),
    ('zerobaseone', 'Kim Gyuvin', 'GYUVIN'),
    ('zerobaseone', 'Park Gunwook', 'GUNWOOK'),
    ('zerobaseone', 'Han Yujin', 'YUJIN'),
    -- Spelled out because upper() may leave the accented letter alone.
    ('blackpink', 'Rosé', 'ROSÉ')
) AS short (slug, old_name, name)
JOIN "groups" ON "groups"."slug" = short.slug
WHERE "group_members"."group_id" = "groups"."id" AND "group_members"."name" = short.old_name;--> statement-breakpoint
-- Her short name can't be matched to the wiki's, so the sync needs the page.
UPDATE "group_members" SET "name" = 'HIYYIH', "wiki_title" = 'Huening Bahiyyih'
WHERE "name" = 'Huening Bahiyyih' AND "group_id" = (SELECT "id" FROM "groups" WHERE "slug" = 'kep1er');--> statement-breakpoint
UPDATE "group_members" SET "name" = upper(regexp_replace("name", '[ .''-]', '', 'g'));
