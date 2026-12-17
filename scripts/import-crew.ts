// Loads the crew list (SRS 6.5) from a private JSON file, all in one transaction:
//   npm run crew:import -- <file> [--production] [--merge]
// The file holds real names, handles and emails, so it lives outside this
// public repo (SEC-4). Shape:
//   { "people": [{ "name": "...", "instagram": "..." | null, "list": "members" | "past", "email": "..." }] }
// email is optional. An existing account with it is linked and approved now;
// otherwise it is reserved and links on that person's first sign-in.
//
// Admins change the list on /members afterwards, so a second run does nothing
// once the table has rows. --merge adds the people who are missing and leaves
// existing rows alone. A handle kept as someone's old one isn't missing.
import "dotenv/config";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { eq } from "drizzle-orm";
import { crew, crewHandles, user } from "../src/db/schema";
import { CREW_LISTS, parseEmail, parseInstagram, parseName, type CrewList } from "../src/lib/crew";

type Person = { name: string; instagram: string | null; list: CrewList; email: string | null };

function readPeople(file: string): Person[] {
  const data = JSON.parse(readFileSync(file, "utf8")) as { people?: Record<string, unknown>[] };
  if (!Array.isArray(data.people) || data.people.length === 0) throw new Error("The file has no people in it.");
  const seen = new Set<string>();
  // Errors give the position, not the person, so nothing personal is printed.
  return data.people.map((p, i) => {
    const name = parseName(p.name);
    const instagram = parseInstagram(p.instagram ?? null);
    const list = CREW_LISTS.find((l) => l === p.list);
    const email = p.email === undefined ? null : parseEmail(p.email);
    if (!name || instagram === undefined || !list || (p.email !== undefined && !email)) {
      throw new Error(`Person ${i + 1} has a bad name, instagram, list or email.`);
    }
    if (email && list !== "members") throw new Error(`Person ${i + 1} has an email but isn't on the members list.`);
    for (const key of [instagram ? `@${instagram}` : `name:${name}`, ...(email ? [email] : [])]) {
      if (seen.has(key)) throw new Error(`Person ${i + 1} repeats an Instagram name, name or email.`);
      seen.add(key);
    }
    return { name, instagram, list, email };
  });
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) throw new Error("Usage: npm run crew:import -- <file> [--production] [--merge]");
  const people = readPeople(resolve(file));

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL.");
  const endpoint = new URL(url).hostname.split(".")[0].replace(/-pooler$/, "");
  const isDevelopment = endpoint === process.env.DEV_DB_ENDPOINT?.trim();
  const members = people.filter((p) => p.list === "members").length;
  console.log(`Database: ${endpoint} (${isDevelopment ? "development" : "NOT development"})`);
  console.log(`File: ${people.length} people, ${members} in members, ${people.length - members} in past credits.`);
  if (!isDevelopment && !args.includes("--production")) {
    throw new Error("This isn't the development database. Add --production if that's what you want.");
  }

  // The Pool driver, because neon-http has no interactive transactions.
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool);
  try {
    const counts = await db.transaction(async (tx) => {
      const existing = await tx.select().from(crew);
      if (existing.length > 0 && !args.includes("--merge")) return null;
      const old = await tx.select({ handle: crewHandles.handle }).from(crewHandles);
      const handles = new Set([...existing.map((c) => c.instagram), ...old.map((h) => h.handle)]);
      const unnamed = new Set(existing.filter((c) => !c.instagram).map((c) => c.name));
      const missing = people.filter((p) => (p.instagram ? !handles.has(p.instagram) : !unnamed.has(p.name)));

      let linked = 0;
      let reserved = 0;
      for (const { email, ...person } of missing) {
        const [account] = email ? await tx.select().from(user).where(eq(user.email, email)) : [];
        if (account?.role === "superadmin") throw new Error("The superadmin can't be on the crew list.");
        await tx.insert(crew).values({ ...person, userId: account?.id, inviteEmail: account ? null : email });
        if (account) {
          await tx.update(user).set({ status: "approved" }).where(eq(user.id, account.id));
          linked++;
        } else if (email) reserved++;
      }
      return { added: missing.length, linked, reserved };
    });
    if (!counts) console.log("The crew list already has people in it, so nothing changed. Add --merge to add missing people.");
    else console.log(`Added ${counts.added}. Linked ${counts.linked} accounts, reserved ${counts.reserved} emails.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
