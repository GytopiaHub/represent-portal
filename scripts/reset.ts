// Resets the database to an empty schema:
//   1. drop every table and enum in the public schema, and the migration log
//   2. rebuild the tables from the migrations in drizzle/
// Destructive: run it yourself. It only runs when DATABASE_URL is on the Neon
// endpoint named in DEV_DB_ENDPOINT, so it can't wipe production by mistake.
import "dotenv/config";
import { execSync } from "node:child_process";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { sql } from "drizzle-orm";

function developmentUrl(): string {
  const url = process.env.DATABASE_URL;
  const expected = process.env.DEV_DB_ENDPOINT?.trim();
  if (!url) throw new Error("Set DATABASE_URL in .env to the Neon development branch.");
  if (!expected) throw new Error("Set DEV_DB_ENDPOINT in .env to the development branch's endpoint ID (ep-...).");
  // The host is <endpoint>.<region>... or <endpoint>-pooler.<region>...
  const endpoint = new URL(url).hostname.split(".")[0].replace(/-pooler$/, "");
  if (endpoint !== expected) {
    throw new Error(`Refusing to reset: DATABASE_URL is on ${endpoint}, but DEV_DB_ENDPOINT is ${expected}.`);
  }
  return url;
}

async function main() {
  const db = drizzle(neon(developmentUrl()));

  console.log("Dropping tables...");
  const { rows: tables } = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public'`,
  );
  for (const { tablename } of tables) {
    await db.execute(sql`drop table if exists ${sql.identifier(tablename)} cascade`);
  }

  console.log("Dropping enums...");
  const { rows: types } = await db.execute<{ typname: string }>(
    sql`select t.typname from pg_type t join pg_namespace n on n.oid = t.typnamespace
        where n.nspname = 'public' and t.typtype = 'e'`,
  );
  for (const { typname } of types) {
    await db.execute(sql`drop type if exists ${sql.identifier(typname)} cascade`);
  }

  console.log("Dropping the migration log...");
  await db.execute(sql`drop schema if exists drizzle cascade`);

  console.log("Running migrations...");
  execSync("npm run db:migrate", { stdio: "inherit" });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
