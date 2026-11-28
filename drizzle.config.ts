import { defineConfig } from "drizzle-kit";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

// Migrations prefer a direct (unpooled) connection when Neon provides one.
const url =
  process.env.DATABASE_URL_UNPOOLED ??
  process.env.POSTGRES_URL_NON_POOLING ??
  process.env.DATABASE_URL ??
  process.env.POSTGRES_URL;

if (!url) {
  throw new Error(
    "No database connection string found (DATABASE_URL). " +
      "In Vercel: open the project's Storage tab, connect a Neon Postgres database to this project " +
      "(tick Production, Preview and Development), then redeploy.",
  );
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
});
