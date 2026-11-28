import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendSignInCode } from "./email";

const https = (host?: string) => (host ? (host.startsWith("http") ? host : `https://${host}`) : undefined);

// Vercel serves each deploy on several addresses (production, per-deploy and per-branch URLs).
// Better Auth rejects sign-in requests from any origin it doesn't trust, so trust all of them.
const vercelOrigins = [
  https(process.env.VERCEL_PROJECT_PRODUCTION_URL),
  https(process.env.VERCEL_URL),
  https(process.env.VERCEL_BRANCH_URL),
].filter((o): o is string => Boolean(o));

const baseURL = process.env.BETTER_AUTH_URL || vercelOrigins[0];

const googleConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

export const auth = betterAuth({
  baseURL,
  trustedOrigins: [...new Set([...(baseURL ? [baseURL] : []), ...vercelOrigins])],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          prompt: "select_account",
        },
      }
    : {},
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 10 * 60,
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "sign-in") return;
        await sendSignInCode(email, otp);
      },
    }),
    nextCookies(),
  ],
});

export const isGoogleConfigured = googleConfigured;
