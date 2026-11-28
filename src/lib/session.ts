import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profile } from "@/db/schema";
import { auth } from "./auth";

/** The signed-in user, or null. Reads the request, so call it inside a Suspense boundary. */
export const getSessionUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image ?? null,
  };
});

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  return user;
}

export const getProfile = cache(async (userId: string) => {
  const rows = await db.select().from(profile).where(eq(profile.userId, userId)).limit(1);
  return rows[0] ?? null;
});

/** Signed-in user who has finished onboarding. Redirects otherwise. */
export async function requireProfile() {
  const user = await requireUser();
  const p = await getProfile(user.id);
  if (!p) redirect("/onboarding");
  return { user, profile: p };
}
