import { sql } from "drizzle-orm";
import { db } from "@/db";
import { emailProvider } from "@/lib/email";

/**
 * Setup check: which settings are present and whether the database answers.
 * Shows only yes/no, never the values.
 */
export async function GET(request: Request) {
  let database: string;
  try {
    await db.execute(sql`select 1 from "verification" limit 1`);
    database = "ok";
  } catch (err) {
    const message = (err as Error).message ?? "";
    database = /relation .* does not exist/i.test(message)
      ? "connected, but tables are missing (migrations didn't run)"
      : process.env.DATABASE_URL || process.env.POSTGRES_URL
        ? "can't connect"
        : "not configured";
  }

  const origin = new URL(request.url).origin;
  const authUrl = process.env.BETTER_AUTH_URL;

  const checks = {
    database,
    authSecret: Boolean(process.env.BETTER_AUTH_SECRET),
    authUrl: authUrl
      ? authUrl.replace(/\/$/, "") === origin
        ? "matches this site"
        : `set, but differs from this address (${origin})`
      : "not set (using Vercel's address)",
    emailSending: { gmail: "Gmail", resend: "Resend", log: false }[emailProvider()],
    googleSignIn: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    ai: Boolean(process.env.ANTHROPIC_API_KEY),
  };

  const ok = database === "ok" && checks.authSecret && Boolean(checks.emailSending);
  return Response.json({ ok, checks }, { headers: { "Cache-Control": "no-store" } });
}
