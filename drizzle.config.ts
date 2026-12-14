import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL in .env to the Neon development branch.");

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  // Neon advises a direct connection for migrations; only the pooled host has "-pooler"
  // (https://neon.com/docs/connect/connection-pooling).
  dbCredentials: { url: url.replace("-pooler.", ".") },
});
