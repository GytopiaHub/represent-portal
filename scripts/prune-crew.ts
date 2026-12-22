// Removes people in Past credits who were never a dancer (SRS 6.5):
//   npm run crew:prune [-- --apply] [--production]
// Without --apply it only lists them. Members is left alone, and so is anyone
// linked to an account or holding an invite. Credits are matched the way the
// pages match them, so run it after a sync.
import "dotenv/config";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { crew, crewHandles, youtubeCredits } from "../src/db/schema";
import { creditMatcher, DANCER_ROLES } from "../src/lib/credits";

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL.");
  const endpoint = new URL(url).hostname.split(".")[0].replace(/-pooler$/, "");
  const isDevelopment = endpoint === process.env.DEV_DB_ENDPOINT?.trim();
  console.log(`Database: ${endpoint} (${isDevelopment ? "development" : "NOT development"})`);
  if (!isDevelopment && !args.includes("--production")) {
    throw new Error("This isn't the development database. Add --production if that's what you want.");
  }

  // The Pool driver, because neon-http has no interactive transactions.
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool);
  try {
    const removed = await db.transaction(async (tx) => {
      const [people, oldHandles, credits] = await Promise.all([
        tx.select({ id: crew.id, name: crew.name, instagram: crew.instagram }).from(crew),
        tx.select().from(crewHandles),
        tx
          .select({ name: youtubeCredits.name, handle: youtubeCredits.handle })
          .from(youtubeCredits)
          .where(inArray(youtubeCredits.role, DANCER_ROLES)),
      ]);
      if (credits.length === 0) throw new Error("There are no dancer credits. Run a sync first.");
      const match = creditMatcher(people, oldHandles);
      const danced = new Set(credits.map(match));

      const past = await tx
        .select({ id: crew.id, name: crew.name, instagram: crew.instagram })
        .from(crew)
        .where(and(eq(crew.list, "past"), isNull(crew.userId), isNull(crew.inviteEmail)))
        .orderBy(crew.name);
      const gone = past.filter((p) => !danced.has(p.id));
      if (apply && gone.length > 0) {
        await tx.delete(crew).where(inArray(crew.id, gone.map((p) => p.id)));
      }
      return gone;
    });

    for (const p of removed) console.log(`  ${p.name}${p.instagram ? ` (@${p.instagram})` : ""}`);
    const verb = apply ? "Removed" : "Would remove";
    console.log(`${verb} ${removed.length} people from Past credits.${apply ? "" : " Add --apply to remove them."}`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
