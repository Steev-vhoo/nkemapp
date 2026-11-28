import "server-only";
import { and, asc, desc, eq, gte, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookInsight, checkIn, friend, generation, reminder, type GenerationKind } from "@/db/schema";

export async function listFriends(userId: string) {
  return db.select().from(friend).where(eq(friend.userId, userId)).orderBy(friend.name);
}

export async function getFriend(userId: string, friendId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(friendId)) return null;
  const rows = await db
    .select()
    .from(friend)
    .where(and(eq(friend.userId, userId), eq(friend.id, friendId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function countFriends(userId: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(friend)
    .where(eq(friend.userId, userId));
  return row?.n ?? 0;
}

/** The most recent batch of each kind for one person, so their page opens with the last results. */
export async function latestBatches(userId: string, friendId: string) {
  const rows = await db
    .select()
    .from(generation)
    .where(and(eq(generation.userId, userId), eq(generation.friendId, friendId)))
    .orderBy(desc(generation.createdAt))
    .limit(60);

  const latest: Partial<Record<GenerationKind, typeof rows>> = {};
  const batchFor: Partial<Record<GenerationKind, string>> = {};
  for (const row of rows) {
    batchFor[row.kind] ??= row.batchId;
    if (row.batchId === batchFor[row.kind]) (latest[row.kind] ??= []).push(row);
  }
  for (const list of Object.values(latest)) list?.reverse();
  return latest;
}

export async function recentTexts(userId: string, friendId: string, kind: "question" | "idea", limit = 15) {
  const rows = await db
    .select({ content: generation.content })
    .from(generation)
    .where(and(eq(generation.userId, userId), eq(generation.friendId, friendId), eq(generation.kind, kind)))
    .orderBy(desc(generation.createdAt))
    .limit(limit);
  return rows.map((r) =>
    r.content.kind === "idea" ? r.content.title : r.content.kind === "question" ? r.content.text : "",
  );
}

export async function savedItems(userId: string) {
  return db
    .select({
      id: generation.id,
      kind: generation.kind,
      content: generation.content,
      createdAt: generation.createdAt,
      friendId: friend.id,
      friendName: friend.name,
      friendColour: friend.colour,
      relationship: friend.relationship,
    })
    .from(generation)
    .innerJoin(friend, eq(friend.id, generation.friendId))
    .where(and(eq(generation.userId, userId), eq(generation.saved, true)))
    .orderBy(desc(generation.createdAt));
}

/** Number of AI requests (suggestion batches and check-in ideas) this user ran in the last 24 hours. */
export async function generationsToday(userId: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [gens] = await db
    .select({ n: sql<number>`count(distinct ${generation.batchId})::int` })
    .from(generation)
    .where(and(eq(generation.userId, userId), gte(generation.createdAt, since)));
  const [checks] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(checkIn)
    .where(and(eq(checkIn.userId, userId), gte(checkIn.createdAt, since), isNotNull(checkIn.support)));
  return (gens?.n ?? 0) + (checks?.n ?? 0);
}

/* ---------- Check-ins & reminders ---------- */

export async function recentCheckIns(userId: string, friendId: string, limit = 3) {
  return db
    .select()
    .from(checkIn)
    .where(and(eq(checkIn.userId, userId), eq(checkIn.friendId, friendId)))
    .orderBy(desc(checkIn.createdAt))
    .limit(limit);
}

export async function friendReminders(userId: string, friendId: string) {
  return db
    .select()
    .from(reminder)
    .where(and(eq(reminder.userId, userId), eq(reminder.friendId, friendId), eq(reminder.done, false)))
    .orderBy(asc(reminder.dueDate));
}

/** Open reminders due on or before `untilDate` (YYYY-MM-DD), across all people. */
export async function upcomingReminders(userId: string, untilDate: string) {
  return db
    .select({
      id: reminder.id,
      text: reminder.text,
      dueDate: reminder.dueDate,
      friendId: friend.id,
      friendName: friend.name,
      friendColour: friend.colour,
    })
    .from(reminder)
    .innerJoin(friend, eq(friend.id, reminder.friendId))
    .where(and(eq(reminder.userId, userId), eq(reminder.done, false), lte(reminder.dueDate, untilDate)))
    .orderBy(asc(reminder.dueDate))
    .limit(8);
}

/** Licensed book insights that fit this relationship (themes list relationships, or "any"). */
export async function insightsFor(relationship: string, limit = 8) {
  const rows = await db
    .select()
    .from(bookInsight)
    .where(
      and(
        eq(bookInsight.active, true),
        sql`(${bookInsight.themes} ? ${relationship} OR ${bookInsight.themes} ? 'any')`,
      ),
    )
    .orderBy(sql`random()`)
    .limit(limit);
  return rows;
}

export async function setSaved(userId: string, ids: string[], saved: boolean) {
  if (ids.length === 0) return;
  await db
    .update(generation)
    .set({ saved })
    .where(and(eq(generation.userId, userId), inArray(generation.id, ids)));
}
