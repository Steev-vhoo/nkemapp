/**
 * Import licensed book insights from a JSON file into the database.
 *
 *   npx tsx scripts/import-insights.ts data/insights.json
 *
 * The file is an array of:
 *   {
 *     "bookTitle": "…",
 *     "author": "…",
 *     "publisher": "…",
 *     "themes": ["partner"],          // who it suits: partner, close_friend, family, coworker, new, or "any"
 *     "insight": "A short lesson from the book, written in your own words."
 *   }
 *
 * Only import books you have permission to use. Write each insight as a short lesson in your own words
 * rather than copying passages; Nkem is instructed to express ideas freshly and credit the book.
 */
import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";
import * as z from "zod";

loadEnvConfig(process.cwd());

const Insight = z.object({
  bookTitle: z.string().min(1),
  author: z.string().min(1),
  publisher: z.string().optional(),
  themes: z.array(z.string()).min(1),
  insight: z.string().min(10).max(500),
});

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Usage: npx tsx scripts/import-insights.ts <file.json>");
  const rows = z.array(Insight).parse(JSON.parse(readFileSync(file, "utf8")));

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  for (const r of rows) {
    await pool.query(
      `insert into book_insight (book_title, author, publisher, themes, insight) values ($1, $2, $3, $4, $5)`,
      [r.bookTitle, r.author, r.publisher ?? null, JSON.stringify(r.themes), r.insight],
    );
  }
  await pool.end();
  console.log(`Imported ${rows.length} insights.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
