import "server-only";
import { findName, type GroupType, type WikiMember } from "@/lib/groups";

// The K-pop Wiki on Fandom, for who is in each group and for photos. API docs:
// https://www.mediawiki.org/wiki/API:Query and https://www.mediawiki.org/wiki/API:Opensearch
const API = "https://kpop.fandom.com/api.php";
// The API caps titles per request at 50.
const BATCH = 50;

export type Thumb = { source: string; width: number; height: number };
type Page = {
  title: string;
  missing?: boolean;
  thumbnail?: Thumb;
  categories?: { title: string }[];
  revisions?: { slots: { main: { content: string } } }[];
};
type Rename = { from: string; to: string };
type Reply = {
  query?: { normalized?: Rename[]; redirects?: Rename[]; pages?: Page[] };
  continue?: Record<string, string>;
};

async function call<T>(params: Record<string, string>): Promise<T> {
  const url = new URL(API);
  for (const [k, v] of Object.entries({ format: "json", formatversion: "2", ...params })) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { "User-Agent": "represent-portal" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Fandom API returned ${res.status}`);
  const data = (await res.json()) as T & { error?: { code?: string } };
  // MediaWiki reports most errors with status 200.
  if (data.error) throw new Error(`Fandom API error: ${data.error.code ?? "unknown"}`);
  return data;
}

// Fetches pages for the given titles, following redirects and API
// continuation. Returns each requested title's final page.
export async function queryPages(titles: string[], params: Record<string, string>) {
  const out = new Map<string, Page>();
  for (let i = 0; i < titles.length; i += BATCH) {
    const batch = titles.slice(i, i + BATCH);
    const renames = new Map<string, string>();
    const pages = new Map<string, Page>();
    let cont: Record<string, string> | undefined = {};
    while (cont) {
      const data: Reply = await call<Reply>({ action: "query", redirects: "1", titles: batch.join("|"), ...params, ...cont });
      for (const r of [...(data.query?.normalized ?? []), ...(data.query?.redirects ?? [])]) renames.set(r.from, r.to);
      // Continued replies repeat each page with only what's new.
      for (const p of data.query?.pages ?? []) pages.set(p.title, { ...pages.get(p.title), ...p });
      cont = data.continue;
    }
    for (const t of batch) {
      let title = t;
      for (let hops = 0; renames.has(title) && hops < 5; hops++) title = renames.get(title)!;
      const page = pages.get(title);
      if (page && !page.missing) out.set(t, page);
    }
  }
  return out;
}

export type WikiGroup = {
  // The page's title.
  page: string;
  // As the group writes it: page titles always start with a capital ("Aespa").
  name: string;
  // Null when the page is in none of TYPE_CATEGORIES.
  type: GroupType | null;
  members: WikiMember[];
};

// The wiki has no category for genderless groups: it lists XLOV as male.
const TYPE_CATEGORIES: Record<string, GroupType> = {
  "Category:Male groups": "boy",
  "Category:Female groups": "girl",
  "Category:Co-ed groups": "coed",
};

// Only the top of the page, which holds the infobox, and the categories above.
const GROUP_INFO = {
  prop: "revisions|categories",
  rvprop: "content",
  rvslots: "main",
  rvsection: "0",
  clcategories: Object.keys(TYPE_CATEGORIES).join("|"),
  cllimit: "max",
};
const textOf = (page: Page) => page.revisions?.[0]?.slots.main.content ?? "";

// Reads the infobox: "| current = * [[Page title|Stage name]]" and so on, one
// field per "|" line. Null when the page isn't a group's or lists no members.
function parseGroup(page: Page): WikiGroup | null {
  const text = textOf(page)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
  const fields = new Map<string, string>();
  let key: string | null = null;
  for (const line of text.split("\n")) {
    const field = /^\s*\|\s*([a-z_ ]+?)\s*=(.*)$/i.exec(line);
    if (field) {
      // The first wins, so a template inside a field can't replace one.
      key = fields.has(field[1].toLowerCase()) ? null : field[1].toLowerCase();
      if (key) fields.set(key, field[2]);
    } else if (/^\s*\}\}/.test(line)) {
      break;
    } else if (key) {
      fields.set(key, `${fields.get(key)}\n${line}`);
    }
  }
  const membersIn = (name: string) =>
    (fields.get(name) ?? "").split(/\n|<br\s*\/?>/i).flatMap((item): WikiMember[] => {
      const link = /^\s*\*?\s*\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/.exec(item);
      if (link) return [{ page: link[1].trim(), name: (link[2] || link[1]).trim() }];
      const plain = /^\s*\*\s*([\p{L}\p{N}][\p{L}\p{N}\p{M} .'-]*)$/u.exec(item);
      return plain ? [{ page: null, name: plain[1].trim() }] : [];
    });
  // "Inactive" is a hiatus or military service, so they're still members.
  let members = [...membersIn("current"), ...membersIn("inactive")];
  // A disbanded group lists everyone as former. A group that's still going with
  // no current members is a bad edit.
  if (members.length === 0 && !/present/i.test(fields.get("years") ?? "present")) members = membersIn("former");
  if (members.length < 2) return null;
  const name = fields.get("name")?.trim() ?? "";
  // In two of them is a mistake on the wiki, so it's left for a person to decide.
  const types = (page.categories ?? []).flatMap((c) => TYPE_CATEGORIES[c.title] ?? []);
  return {
    page: page.title,
    name: /^[^[\]{}<>|]+$/.test(name) ? name : page.title,
    type: types.length === 1 ? types[0] : null,
    members,
  };
}

// The groups on the given pages. Pages that aren't a group's are left out.
export async function fetchGroups(titles: string[]) {
  const groups = new Map<string, WikiGroup>();
  for (const [title, page] of await queryPages(titles, GROUP_INFO)) {
    const group = parseGroup(page);
    if (group) groups.set(title, group);
  }
  return groups;
}

// Looks a name up in any spelling: exact titles are case-sensitive, and "IZNA"
// would miss. The search guesses when it has no match, so the page must use the name.
export async function searchGroup(name: string): Promise<WikiGroup | null> {
  const [, titles] = await call<[string, string[]]>({ action: "opensearch", search: name, limit: "1", redirects: "resolve" });
  if (!titles[0]) return null;
  const page = (await queryPages([titles[0]], GROUP_INFO)).get(titles[0]);
  if (!page || findName(`${page.title}\n${textOf(page)}`, name) < 0) return null;
  return parseGroup(page);
}
