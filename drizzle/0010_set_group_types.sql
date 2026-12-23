-- Typed by hand. The wiki agrees, except that it lists XLOV as a male group.
UPDATE "groups" SET "type" = 'boy' WHERE "slug" IN (
  'seventeen', 'ateez', 'tws', 'bts', 'zerobaseone', 'and-team', 'cortis', 'tomorrow-x-together',
  'alpha-drive-one', 'tnx'
);--> statement-breakpoint
UPDATE "groups" SET "type" = 'girl' WHERE "slug" IN (
  'le-sserafim', 'izna', 'ive', 'kep1er', 'hearts2hearts', 'itzy', 'kiss-of-life', 'red-velvet', 'aespa',
  'blackpink', 'girlset', 'illit', 'iz-one', 'katseye', 'pristin', 'stayc', 'tri-be', 'triples', 'unchild', 'wjsn'
);--> statement-breakpoint
UPDATE "groups" SET "type" = 'genderless' WHERE "slug" = 'xlov';
