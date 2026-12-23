// Creates the superadmin (SRS 6.5). Safe to run again, in one transaction: the
// user with SUPERADMIN_EMAIL is created, or made the approved superadmin if they
// already exist. Any other superadmin becomes an admin, so changing the email
// leaves no hidden account behind. Other users are left alone.
// The email comes from the environment because real emails can't be committed (SEC-4).
import "dotenv/config";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { and, eq, ne } from "drizzle-orm";
import { user } from "../src/db/schema";

async function main() {
  const adminEmail = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) throw new Error("Set SUPERADMIN_EMAIL in .env to the superadmin's Google email.");

  // The Pool driver, because neon-http has no interactive transactions.
  const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
  const db = drizzle(pool);
  try {
    await db.transaction(async (tx) => {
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
    console.log("Seeded the superadmin.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
