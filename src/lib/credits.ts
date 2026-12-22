// Reads credits out of a YouTube description, and matches them to the crew
// list (SRS 6.1). The usual line is "#CHARACTER - Name (ig: @handle)" for a
// dancer and "Editor: Name (ig: @handle)" for everyone else. Only dancers are
// kept.

export type Credit = {
  // As written in the description.
  name: string;
  // Lowercase, without the @. Null when the line gives none.
  handle: string | null;
  // One of DANCER_ROLES.
  role: string;
  // Only for the Character role.
  character: string | null;
};

// The roles that count as being in a video, in the order they're listed. The
// others are read only to keep their lines from passing for dancers.
export const DANCER_ROLES = ["Character", "Dancer", "Backup"];

export const compareRoles = (a: string, b: string) => DANCER_ROLES.indexOf(a) - DANCER_ROLES.indexOf(b);

export const creditLabel = (c: { role: string; character: string | null }) => c.character ?? c.role;

// Spellings seen in the descriptions, typos included. The non-dancer roles stay
// so their lines are recognised and skipped.
const KNOWN_ROLES: [RegExp, string][] = [
  [/^(manager|manger)s?(-?nims?)?$/, "Manager"],
  [/^videographers?$/, "Videographer"],
  [/^editors?$/, "Editor"],
  [/^collats?$/, "Collats"],
  [/^directors?$/, "Director"],
  [/^choreographers?$/, "Choreographer"],
  [/^light(ing|s)$/, "Lighting"],
  [/^back ?-?ups?( dancers?)?$/, "Backup"],
  [/^dancers?$/, "Dancer"],
];
const knownRole = (label: string) => KNOWN_ROLES.find(([re]) => re.test(label.toLowerCase()))?.[1] ?? null;

// Labels on lines that point to the crew's own account.
const NOT_A_ROLE = /^(ig|insta|instagram|follow.*|tiktok|youtube|email|contact)$/i;

// The lookbehind keeps email addresses out.
const HANDLE = /(?:https?:\/\/)?(?:www\.)?instagram\.com\/@?([\w.]+)\/?(?:\?[^\s)]*)?|(?<![\w.])@\s*([\w.]+)/gi;
// "& Co" belongs to a business name.
const SEPARATOR = /\s*(?:,|&(?!\s*co\b)|\+|\/|;|\band\b)\s*/i;

const handlesIn = (text: string) =>
  // Instagram names can't end in a dot, so one there is punctuation.
  [...text.matchAll(HANDLE)].map((m) => (m[1] ?? m[2]).toLowerCase().replace(/\.+$/, "")).filter(Boolean);

// "(ig: handle)" without the @, a slip seen in a few descriptions. Only inside
// brackets and after the label, where nothing else would be written.
const LABELLED_HANDLE = /^\s*(?:ig|insta|instagram)\s*:\s*@?([\w.]+)\s*$/i;
const bracketHandles = (text: string) => {
  const found = handlesIn(text);
  const m = found.length === 0 ? LABELLED_HANDLE.exec(text) : null;
  return m ? [m[1].toLowerCase().replace(/\.+$/, "")].filter(Boolean) : found;
};
const bracketedHandle = (line: string) => [...line.matchAll(/\(([^()]*)\)/g)].some((m) => bracketHandles(m[1]).length > 0);

const cleanName = (text: string) =>
  text
    .replace(/\bas\s+#.*$/i, "")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.]+$/gu, "")
    .replace(/\s+/g, " ");
const namesIn = (text: string) => text.split(SEPARATOR).map(cleanName).filter(Boolean);

type Person = { name: string; handle: string | null };

function peopleIn(text: string): Person[] {
  const people: Person[] = [];
  let rest = text;
  // "Name (ig: @handle)", any number of times. Also "A & B (ig: @a & @b)".
  for (const m of text.matchAll(/([^()]*)\(([^()]*)\)?/g)) {
    const handles = bracketHandles(m[2]);
    if (handles.length === 0) continue;
    const names = namesIn(m[1]);
    const offset = names.length - handles.length;
    names.forEach((name, i) => people.push({ name, handle: handles[i - offset] ?? null }));
    // More handles than names: the handle stands in for the name.
    handles.slice(0, Math.max(0, -offset)).forEach((h) => people.push({ name: h, handle: h }));
    rest = rest.replace(m[0], "");
  }
  // Whoever is left has no brackets: "Name", "Name @handle" or "@handle".
  for (const part of rest.replace(/\([^()]*\)/g, "").split(SEPARATOR)) {
    const [handle = null] = handlesIn(part);
    const name = cleanName(part.replace(HANDLE, "")) || handle;
    if (name) people.push({ name, handle });
  }
  return people;
}

// Without a handle, only something shaped like a name counts as a person.
const looksLikeName = (name: string) => /^\p{Lu}[\p{L}\p{M}'. -]{0,39}$/u.test(name) && name.split(" ").length <= 4;

export function parseCredits(description: string): Credit[] {
  const credits: Credit[] = [];
  for (const raw of description.split(/\r?\n/)) {
    const line = raw.trim();
    const hasHandle = handlesIn(line).length > 0 || bracketedHandle(line);

    // "#CHARACTER - Name (...)". The dash needs a space on one side, so that
    // a name like J-HOPE stays whole.
    const before = /^[^\p{L}\p{N}#]*(#.+?)(?:\s*[-–—:]\s+|\s+[-–—:]\s*)(.*)$/u.exec(line);
    // "Name (...) as #CHARACTER"
    const after = /\)\s*as\s+#(\S+)/i.exec(line);
    if (before || (hasHandle && after)) {
      const character = before
        ? before[1].replace(/\([^)]*\)/g, "").replace(/#/g, "").replace(/\s+/g, " ").trim()
        : after![1];
      const text = before ? before[2] : line.slice(0, after!.index + 1);
      // A name without a handle is checked again once the whole cast is read.
      for (const p of peopleIn(text)) {
        if (p.handle || looksLikeName(p.name)) credits.push({ ...p, role: "Character", character });
      }
      continue;
    }

    // "Editor & Collats: Name (...)"
    const labelled = /^[^\p{L}#@]*(\p{L}[\p{L} &/,+-]*?)(?:\(s\))?\s*[:：]\s*(.*)$/u.exec(line);
    if (labelled) {
      const [, label, text] = labelled;
      if (NOT_A_ROLE.test(label.trim())) continue;
      const parts = label.split(SEPARATOR).filter(Boolean);
      const known = parts.map(knownRole);
      // An unknown label needs a handle beside it, or any "word: text" line would count.
      if (!hasHandle && !known.every(Boolean)) continue;
      for (const p of peopleIn(text)) {
        if (!p.handle && !looksLikeName(p.name)) continue;
        parts.forEach((part, i) => credits.push({ ...p, role: known[i] ?? part.trim(), character: null }));
      }
      continue;
    }

    // "Name (@handle), Name (@handle)", under the characters. The brackets
    // keep out sentences that mention an account.
    if (hasHandle && (/\([^()]*(@|instagram\.com)/i.test(line) || bracketedHandle(line))) {
      for (const p of peopleIn(line)) if (p.handle) credits.push({ ...p, role: "Dancer", character: null });
    }
  }

  // Listed without a character while others have one means a backup dancer.
  // A "#WORD - Words" line with no handle is a dancer only in a cast where
  // others have handles. Otherwise it's more likely a hashtag in a sentence.
  const hasCharacters = credits.some((c) => c.role === "Character" && c.handle);
  const seen = new Set<string>();
  return credits
    .filter((c) => hasCharacters || c.role !== "Character" || c.handle)
    .map((c) => (hasCharacters && c.role === "Dancer" ? { ...c, role: "Backup" } : c))
    .filter((c) => DANCER_ROLES.includes(c.role))
    .filter((c) => {
      const key = [c.handle ?? c.name.toLowerCase(), c.role, c.character].join("|");
      return seen.has(key) ? false : seen.add(key);
    });
}

type CrewPerson = { id: number; name: string; instagram: string | null };

// Finds whose credit it is: by handle, current before old, or by name when
// the credit has no handle and only one person has that name.
export function creditMatcher(people: CrewPerson[], oldHandles: { handle: string; crewId: number }[]) {
  const byHandle = new Map(oldHandles.map((h) => [h.handle, h.crewId]));
  const byName = new Map<string, number | null>();
  for (const p of people) {
    if (p.instagram) byHandle.set(p.instagram, p.id);
    const name = p.name.toLowerCase();
    byName.set(name, byName.has(name) ? null : p.id);
  }
  return (c: { name: string; handle: string | null }): number | null =>
    (c.handle ? byHandle.get(c.handle) : byName.get(c.name.toLowerCase())) ?? null;
}
