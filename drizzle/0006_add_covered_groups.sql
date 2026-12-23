-- Every group covered so far, with names and line order typed by hand. Runs once.
-- Groups already in the table are left alone, members included. From here on the
-- table is the master copy, and the video sync keeps it current (SRS 6.2).
WITH list (slug, name, members) AS (
  VALUES
    ('seventeen', 'SEVENTEEN', ARRAY['S.COUPS', 'Jeonghan', 'Joshua', 'Jun', 'Hoshi', 'Wonwoo', 'Woozi', 'THE 8', 'Mingyu', 'DK', 'Seungkwan', 'Vernon', 'Dino']),
    ('ateez', 'ATEEZ', ARRAY['Hongjoong', 'Seonghwa', 'Yunho', 'Yeosang', 'San', 'Mingi', 'Wooyoung', 'Jongho']),
    ('tws', 'TWS', ARRAY['Shinyu', 'Dohoon', 'Youngjae', 'Hanjin', 'Jihoon', 'Kyungmin']),
    ('bts', 'BTS', ARRAY['RM', 'Jin', 'SUGA', 'j-hope', 'Jimin', 'V', 'Jung Kook']),
    ('le-sserafim', 'LE SSERAFIM', ARRAY['Kim Chaewon', 'Sakura', 'Huh Yunjin', 'Kazuha', 'Hong Eunchae']),
    ('ive', 'IVE', ARRAY['An Yujin', 'Gaeul', 'Rei', 'Jang Wonyoung', 'Liz', 'Leeseo']),
    ('and-team', '&TEAM', ARRAY['EJ', 'K', 'Fuma', 'Nicholas', 'Yuma', 'Jo', 'Harua', 'Taki', 'Maki']),
    ('izna', 'izna', ARRAY['Mai', 'Bang Jeemin', 'Koko', 'Choi Jungeun', 'Jeong Saebi', 'Ryu Sarang']),
    ('zerobaseone', 'ZEROBASEONE', ARRAY['Sung Hanbin', 'Kim Jiwoong', 'Seok Matthew', 'Kim Taerae', 'Park Gunwook']),
    ('kiss-of-life', 'KISS OF LIFE', ARRAY['Natty', 'Julie', 'Belle', 'Haneul']),
    ('tomorrow-x-together', 'TOMORROW X TOGETHER', ARRAY['Yeonjun', 'Soobin', 'Beomgyu', 'Taehyun', 'Huening Kai']),
    ('red-velvet', 'Red Velvet', ARRAY['Irene', 'Seulgi', 'Wendy', 'Joy', 'Yeri']),
    ('cortis', 'CORTIS', ARRAY['Martin', 'James', 'Juhoon', 'Seonghyeon', 'Keonho']),
    ('hearts2hearts', 'Hearts2Hearts', ARRAY['Jiwoo', 'Carmen', 'Yuha', 'Stella', 'Juun', 'A-na', 'Ian', 'Ye-on']),
    ('itzy', 'ITZY', ARRAY['Yeji', 'Lia', 'Ryujin', 'Chaeryeong', 'Yuna']),
    ('blackpink', 'BLACKPINK', ARRAY['Jisoo', 'Jennie', 'Rosé', 'Lisa']),
    ('aespa', 'aespa', ARRAY['Karina', 'Giselle', 'Winter', 'Ningning']),
    ('illit', 'ILLIT', ARRAY['Yunah', 'Minju', 'Moka', 'Wonhee', 'Iroha']),
    ('katseye', 'KATSEYE', ARRAY['Sophia', 'Lara', 'Daniela', 'Megan', 'Manon', 'Yoonchae']),
    ('girlset', 'GIRLSET', ARRAY['Lexi', 'Savanna', 'Camila', 'Kendall']),
    ('xlov', 'XLOV', ARRAY['Wumuti', 'Rui', 'Hyun', 'Haru']),
    ('enhypen', 'ENHYPEN', ARRAY['Jungwon', 'Jay', 'Jake', 'Sunghoon', 'Sunoo', 'Ni-ki']),
    ('unchild', 'UNCHILD', ARRAY['Yeeun', 'Heekie', 'Tina', 'Ako', 'Evon', 'Haeun']),
    ('alpha-drive-one', 'ALPHA DRIVE ONE', ARRAY['Junseo', 'Arno', 'Leo', 'Geonwoo', 'Sangwon', 'Xinlong', 'Anxin', 'Sanghyeon']),
    ('wjsn', 'WJSN', ARRAY['SeolA', 'Bona', 'EXY', 'Soobin', 'Luda', 'Dawon', 'Eunseo', 'Yeoreum', 'Dayoung', 'Yeonjung']),
    ('kep1er', 'Kep1er', ARRAY['Yujin', 'Xiaoting', 'Chaehyun', 'Dayeon', 'Hikaru', 'Huening Bahiyyih']),
    ('iz-one', 'IZ*ONE', ARRAY['Eunbi', 'Sakura', 'Hyewon', 'Yena', 'Chaeyeon', 'Chaewon', 'Minju', 'Nako', 'Hitomi', 'Yuri', 'Yujin', 'Wonyoung']),
    ('tri-be', 'TRI.BE', ARRAY['SongSun', 'Kelly', 'JinHa', 'HyunBin', 'Jia', 'SoEun', 'Mire']),
    ('pristin', 'PRISTIN', ARRAY['Nayoung', 'Roa', 'Yuha', 'Eunwoo', 'Rena', 'Kyulkyung', 'Yehana', 'Sungyeon', 'Xiyeon', 'Kyla']),
    ('triples', 'tripleS', ARRAY['SeoYeon', 'HyeRin', 'JiWoo', 'ChaeYeon', 'YooYeon', 'SooMin', 'NaKyoung', 'YuBin', 'Kaede', 'DaHyun', 'Kotone', 'YeonJi', 'Nien', 'SoHyun', 'Xinyu', 'Mayu', 'Lynn', 'JooBin', 'HaYeon', 'ShiOn', 'ChaeWon', 'Sullin', 'SeoAh', 'JiYeon']),
    ('stayc', 'STAYC', ARRAY['Sumin', 'Sieun', 'Isa', 'Seeun', 'Yoon', 'J']),
    ('tnx', 'TNX', ARRAY['Tae Hun', 'Hyun Soo', 'Jun Hyeok', 'Hwi', 'Sung Jun'])
), added AS (
  INSERT INTO "groups" ("slug", "name")
  SELECT slug, name FROM list
  ON CONFLICT ("slug") DO NOTHING
  RETURNING "id", "slug"
)
INSERT INTO "group_members" ("group_id", "name", "position")
SELECT added.id, m.name, m.position
FROM added
JOIN list ON list.slug = added.slug
CROSS JOIN LATERAL unnest(list.members) WITH ORDINALITY AS m (name, position);--> statement-breakpoint
UPDATE "group_members" SET "name" = 'Lexi' WHERE "name" = 'Lexie' AND "group_id" = (SELECT "id" FROM "groups" WHERE "slug" = 'girlset');--> statement-breakpoint
UPDATE "group_members" SET "name" = 'Savanna' WHERE "name" = 'Savannah' AND "group_id" = (SELECT "id" FROM "groups" WHERE "slug" = 'girlset');
