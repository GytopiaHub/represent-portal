// Matches cover titles to groups, and the wiki's member lists to ours (SRS 6.2).

export const GROUP_TYPES = ["boy", "girl", "coed", "genderless"] as const;
export type GroupType = (typeof GROUP_TYPES)[number];
export const GROUP_TYPE_LABELS: Record<GroupType, string> = {
  boy: "Boy group",
  girl: "Girl group",
  coed: "Co-ed group",
  genderless: "Genderless group",
};

// Acts that go by something other than their group's name. The K-pop Wiki can't
// say which group a show, soloist or unit should count as, so add new ones here.
const OTHER_NAMES: Record<string, string> = {
  TXT: "TOMORROW X TOGETHER",
  ZB1: "ZEROBASEONE",
  // Survival shows count as the group they formed.
  "BOYS II PLANET": "ALPHA DRIVE ONE",
  "BOYS PLANET": "ZEROBASEONE",
  "I-LAND2": "izna",
  GP999: "Kep1er",
  // Soloists and units.
  "HOSHI x WOOZI": "SEVENTEEN",
  DINO: "SEVENTEEN",
  PICHEOLIN: "SEVENTEEN",
  JUN: "SEVENTEEN",
  "J-HOPE": "BTS",
  "YEJI x RYUJIN": "ITZY",
  DAYOUNG: "WJSN",
  "JO YURI": "IZ*ONE",
};

// Titles look like "[ONE TAKE] ARTIST (한글) - SONG | [RepresENT] DANCE COVER".
export const songLabel = (title: string) =>
  title
    .replace(/^\s*\[[^\]]*\]/, "")
    .split(/\||\[?RepresENT/i)[0]
    .trim();

// Only a dash with a space beside it, so "J-HOPE" and "I-LAND2" stay whole.
const artistPart = (title: string) => songLabel(title).split(/\s[-–—]|[-–—]\s/)[0];

// The artist as the wiki would know them: no Korean, brackets or quoted song.
export function artistName(title: string) {
  const artist = artistPart(title);
  const clean = (s: string) =>
    s
      .split(/['"‘’“”]/)[0]
      .replace(/\p{Script=Hangul}+/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  // "준 (JUN)" has its Latin name in the brackets.
  return clean(artist.replace(/\([^)]*\)/g, " ")) || clean(/\(([^)]*)\)/.exec(artist)?.[1] ?? "");
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Where a name stands in a text as a whole word, ignoring case, or -1.
export const findName = (text: string, name: string) =>
  text.search(new RegExp(`(?<![\\p{L}\\p{N}])${escape(name)}(?![\\p{L}\\p{N}])`, "iu"));

function firstName(text: string, groupNames: string[]) {
  const names: [string, string][] = [...groupNames.map((n): [string, string] => [n, n]), ...Object.entries(OTHER_NAMES)];
  let best: { at: number; length: number; group: string } | null = null;
  for (const [name, group] of names) {
    const at = findName(text, name);
    if (at < 0) continue;
    if (!best || at < best.at || (at === best.at && name.length > best.length)) best = { at, length: name.length, group };
  }
  return best?.group ?? null;
}

// The group named in the artist part. It may be one that isn't stored yet, when
// it comes from OTHER_NAMES.
export const groupInArtist = (title: string, groupNames: string[]) => firstName(artistPart(title), groupNames);

// The group named anywhere, for titles written "SONG - ARTIST". A song can share
// a group's name, so this is only for when the artist part leads nowhere.
export const groupInTitle = (title: string, groupNames: string[]) => firstName(songLabel(title), groupNames);

export const groupSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

// NFD splits accents into marks, which the filter drops along with spaces and
// punctuation, so "Rosé" matches "Rose" and "THE 8" matches "The8".
export const foldName = (s: string) =>
  s
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

// How member names are stored: as the crew writes characters in descriptions, in
// capitals with no spaces or punctuation. Accents stay ("ROSÉ").
export const memberName = (s: string) => s.normalize("NFC").toUpperCase().replace(/[^\p{L}\p{N}]/gu, "") || s;

// page is null when the wiki lists a member without linking them.
export type WikiMember = { name: string; page: string | null };
export type StoredMember = { id: number; name: string; wikiTitle: string | null; active: boolean };

// "Kim Jiwoong" ends with "Jiwoong", by whole words so "Haeun" isn't "Eun".
function endsWithName(long: string, short: string) {
  const words = long.split(/\s+/);
  return words.some((_, i) => i > 0 && foldName(words.slice(i).join(" ")) === foldName(short));
}

// Pairs our members with the wiki's, so only real changes count as joining or
// leaving. Surer matches go first, and each wiki member is used once.
export function compareMembers(stored: StoredMember[], wiki: WikiMember[]) {
  const pairs = new Map<number, WikiMember>();
  const free = new Set(wiki);
  const rules: ((s: StoredMember, w: WikiMember) => boolean)[] = [
    (s, w) => w.page !== null && s.wikiTitle === w.page,
    (s, w) =>
      foldName(s.name) === foldName(w.name) ||
      (w.page !== null && foldName(s.name) === foldName(w.page.replace(/\s*\([^)]*\)$/, ""))),
    (s, w) => endsWithName(s.name, w.name) || endsWithName(w.name, s.name),
  ];
  for (const rule of rules) {
    for (const s of stored) {
      if (pairs.has(s.id)) continue;
      const matches = [...free].filter((w) => rule(s, w));
      if (matches.length !== 1) continue;
      pairs.set(s.id, matches[0]);
      free.delete(matches[0]);
    }
  }
  return { pairs, joined: [...free] };
}
