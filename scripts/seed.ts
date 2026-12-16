// Loads the reference data in src/db/seed/ (SRS 6.2) and the superadmin
// (SRS 6.5). Safe to run again, all in one transaction:
// - groups are upserted by slug and each seeded group's members are replaced;
//   groups not in the seed are left alone.
// - the user with BOOTSTRAP_ADMIN_EMAIL is created, or made the approved
//   superadmin if they already exist. Any other superadmin becomes an admin, so
//   changing the email leaves no hidden account behind. Other users are left alone.
// The email comes from the environment because real emails can't be committed (SEC-4).
import "dotenv/config";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { and, eq, ne, sql } from "drizzle-orm";
import { groupMembers, groups, user } from "../src/db/schema";
import { seedGroups } from "../src/db/seed/groups";

async function main() {
  const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) throw new Error("Set BOOTSTRAP_ADMIN_EMAIL in .env to the superadmin's Google email.");

  // The Pool driver, because neon-http has no interactive transactions.
  const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
  const db = drizzle(pool);
  try {
    await db.transaction(async (tx) => {
      for (const g of seedGroups) {
        const [row] = await tx
          .insert(groups)
          .values({ slug: g.slug, name: g.name })
          .onConflictDoUpdate({ target: groups.slug, set: { name: sql`excluded.name` } })
          .returning({ id: groups.id });
        await tx.delete(groupMembers).where(eq(groupMembers.groupId, row.id));
        await tx
          .insert(groupMembers)
          .values(g.members.map((name, i) => ({ groupId: row.id, name, position: i + 1 })));
      }
      await tx
        .update(user)
        .set({ role: "admin" })
        .where(and(eq(user.role, "superadmin"), ne(user.email, adminEmail)));
      // A placeholder name: their first Google sign-in links to this row by
      // email and replaces it with their Google name and photo.
      await tx
        .insert(user)
        .values({
          id: crypto.randomUUID(),
          name: "Admin",
          email: adminEmail,
          emailVerified: true,
          role: "superadmin",
          status: "approved",
        })
        .onConflictDoUpdate({
          target: user.email,
          set: { role: "superadmin", status: "approved", emailVerified: true },
        });
    });
    const members = seedGroups.reduce((n, g) => n + g.members.length, 0);
    console.log(`Seeded ${seedGroups.length} groups, ${members} group members and the superadmin.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
