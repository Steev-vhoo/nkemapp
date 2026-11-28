"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/db";
import { friend, generation, profile, type GenerationContent, type GenerationKind } from "@/db/schema";
import {
  AiError,
  generateIdeas,
  generateMessages,
  generateQuestions,
  summarizeFriend,
} from "@/lib/ai";
import {
  AGE_RANGES,
  AREAS,
  BUDGETS,
  CARE_STYLES,
  COLOURS,
  COMM_STYLES,
  IDEA_SETTING,
  IDEA_WHEN,
  KNOWN_FOR,
  QUESTION_CATEGORIES,
  RELATIONSHIPS,
  TONES,
  VIBES,
  occasionsFor,
} from "@/lib/constants";
import {
  countFriends,
  generationsToday,
  getFriend,
  insightsFor,
  recentTexts,
  setSaved,
} from "@/lib/data";
import { getProfile, requireProfile, requireUser } from "@/lib/session";

const DAILY_LIMIT = Number(process.env.DAILY_GENERATION_LIMIT ?? 40);

const optional = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const oneOf = (values: readonly string[]) =>
  z
    .string()
    .optional()
    .transform((v) => (v && values.includes(v) ? v : null));

/* ---------- Your profile ---------- */

const ProfileInput = z.object({
  displayName: z.string().trim().min(1, "Tell us your name").max(60),
  ageRange: z.enum(AGE_RANGES as [string, ...string[]], { message: "Pick your age range" }),
  area: z.enum(AREAS as [string, ...string[]], { message: "Pick your area" }),
  commStyle: z.enum(COMM_STYLES as [string, ...string[]], { message: "Pick how you keep in touch" }),
});

export type FormState = { error?: string } | undefined;

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = ProfileInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const existing = await getProfile(user.id);
  await db
    .insert(profile)
    .values({ userId: user.id, ...parsed.data })
    .onConflictDoUpdate({
      target: profile.userId,
      set: { ...parsed.data, updatedAt: new Date() },
    });

  if (existing) {
    revalidatePath("/me");
    redirect("/me?saved=1");
  }
  // First time: no revalidation here, so the onboarding page doesn't re-render and race this redirect.
  redirect("/welcome");
}

/* ---------- People ---------- */

const FriendInput = z.object({
  name: z.string().trim().min(1, "Add their name").max(60),
  relationship: z.enum(RELATIONSHIPS.map((r) => r.value) as [string, ...string[]], {
    message: "Pick who they are to you",
  }),
  relationshipDetail: optional(40),
  ageRange: oneOf(AGE_RANGES),
  area: oneOf(AREAS),
  howMet: optional(200),
  knownFor: oneOf(KNOWN_FOR),
  interests: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  careStyle: oneOf(CARE_STYLES.map((c) => c.value)),
  commStyle: oneOf(COMM_STYLES),
  vibe: oneOf(VIBES),
  budget: oneOf(BUDGETS.map((b) => b.value)),
  avoid: optional(300),
  birthday: z
    .string()
    .optional()
    .transform((v) => (v && /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) ? v : null)),
  notes: optional(600),
});

export type FriendInputValues = z.input<typeof FriendInput>;

export async function createFriend(values: FriendInputValues): Promise<FormState> {
  const { user, profile: p } = await requireProfile();
  const parsed = FriendInput.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const n = await countFriends(user.id);
  const [row] = await db
    .insert(friend)
    .values({ userId: user.id, ...parsed.data, colour: COLOURS[n % COLOURS.length] })
    .returning();

  try {
    const summary = await summarizeFriend(p, row);
    await db.update(friend).set({ summary }).where(eq(friend.id, row.id));
  } catch (err) {
    // The person is saved either way; the summary can be filled in on the next edit.
    console.error("[nkem] summary failed", err);
  }

  revalidatePath("/people");
  redirect(`/people/${row.id}`);
}

export async function updateFriend(friendId: string, values: FriendInputValues): Promise<FormState> {
  const { user, profile: p } = await requireProfile();
  const parsed = FriendInput.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const [row] = await db
    .update(friend)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(friend.id, friendId), eq(friend.userId, user.id)))
    .returning();
  if (!row) return { error: "We couldn't find that person." };

  try {
    const summary = await summarizeFriend(p, row);
    await db.update(friend).set({ summary }).where(eq(friend.id, row.id));
  } catch (err) {
    console.error("[nkem] summary failed", err);
  }

  revalidatePath("/people");
  redirect(`/people/${row.id}`);
}

export async function deleteFriend(friendId: string) {
  const user = await requireUser();
  await db.delete(friend).where(and(eq(friend.id, friendId), eq(friend.userId, user.id)));
  revalidatePath("/people");
  redirect("/people");
}

export async function markTalked(friendId: string) {
  const user = await requireUser();
  await db
    .update(friend)
    .set({ lastContactedAt: new Date() })
    .where(and(eq(friend.id, friendId), eq(friend.userId, user.id)));
  revalidatePath("/people");
  revalidatePath(`/people/${friendId}`);
}

/* ---------- AI generation ---------- */

export type GeneratedItem = { id: string; content: GenerationContent; saved: boolean };
export type GenerateResult = { ok: true; items: GeneratedItem[] } | { ok: false; error: string };

export async function generate(
  friendId: string,
  kind: GenerationKind,
  input: Record<string, string>,
): Promise<GenerateResult> {
  const { user, profile: p } = await requireProfile();
  const f = await getFriend(user.id, friendId);
  if (!f) return { ok: false, error: "We couldn't find that person." };

  if ((await generationsToday(user.id)) >= DAILY_LIMIT) {
    return {
      ok: false,
      error: `You've reached today's limit of ${DAILY_LIMIT} suggestions. Come back tomorrow!`,
    };
  }

  try {
    let contents: GenerationContent[];
    if (kind === "message") {
      const occasion = occasionsFor(f.relationship).includes(input.occasion) ? input.occasion : "Just checking in";
      const tone = TONES.includes(input.tone) ? input.tone : "Sweet";
      const insights = await insightsFor(f.relationship);
      const out = await generateMessages({ profile: p, friend: f, occasion, tone, insights });
      contents = out.map((m) => ({ kind: "message", text: m.text, inspiredBy: m.inspiredBy }));
      input = { occasion, tone };
    } else if (kind === "question") {
      const category = QUESTION_CATEGORIES.includes(input.category) ? input.category : "Light";
      const recent = await recentTexts(user.id, f.id, "question");
      const out = await generateQuestions({ profile: p, friend: f, category, recent });
      contents = out.map((text) => ({ kind: "question", text, category }));
      input = { category };
    } else {
      const budget = BUDGETS.some((b) => b.value === input.budget) ? input.budget : (f.budget ?? "mid");
      const when = IDEA_WHEN.includes(input.when) ? input.when : "Any time";
      const setting = IDEA_SETTING.includes(input.setting) ? input.setting : "Any";
      const recent = await recentTexts(user.id, f.id, "idea");
      const out = await generateIdeas({ profile: p, friend: f, budget, when, setting, recent });
      contents = out.map((idea) => ({ kind: "idea", ...idea }));
      input = { budget, when, setting };
    }

    if (contents.length === 0) return { ok: false, error: "Nothing came back. Please try again." };

    const batchId = randomUUID();
    const rows = await db
      .insert(generation)
      .values(contents.map((content) => ({ userId: user.id, friendId: f.id, batchId, kind, input, content })))
      .returning({ id: generation.id, content: generation.content, saved: generation.saved });
    return { ok: true, items: rows };
  } catch (err) {
    if (err instanceof AiError) return { ok: false, error: err.message };
    console.error("[nkem] generation failed", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function toggleSaved(generationId: string, saved: boolean) {
  const user = await requireUser();
  await setSaved(user.id, [generationId], saved);
  revalidatePath("/saved");
  return saved;
}
