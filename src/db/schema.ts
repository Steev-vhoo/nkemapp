import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/* ---------- Better Auth tables ---------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/* ---------- Nkem tables ---------- */

/** The signed-in person's own answers, used to tailor every suggestion. */
export const profile = pgTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  ageRange: text("age_range").notNull(),
  area: text("area").notNull(),
  commStyle: text("comm_style").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** A person the user wants to stay close to (friend, partner, family, coworker). */
export const friend = pgTable(
  "friend",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    relationship: text("relationship").notNull(),
    relationshipDetail: text("relationship_detail"),
    ageRange: text("age_range"),
    area: text("area"),
    howMet: text("how_met"),
    knownFor: text("known_for"),
    interests: jsonb("interests").$type<string[]>().notNull().default([]),
    careStyle: text("care_style"),
    commStyle: text("comm_style"),
    vibe: text("vibe"),
    budget: text("budget"),
    avoid: text("avoid"),
    birthday: text("birthday"), // "MM-DD"
    notes: text("notes"),
    colour: text("colour").notNull().default("pink"),
    summary: text("summary"),
    lastContactedAt: timestamp("last_contacted_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("friend_user_idx").on(t.userId)],
);

export type GenerationKind = "message" | "question" | "idea";

export type GenerationContent =
  | { kind: "message"; text: string; inspiredBy?: string | null }
  | { kind: "question"; text: string; category: string }
  | {
      kind: "idea";
      title: string;
      why: string;
      cost: string;
      duration: string;
      setting: string;
      area: string;
    };

/** One AI-generated item (a message, a question or an idea). Saved ones show on the Saved page. */
export const generation = pgTable(
  "generation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    friendId: uuid("friend_id")
      .notNull()
      .references(() => friend.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id").notNull(),
    kind: text("kind").$type<GenerationKind>().notNull(),
    input: jsonb("input").$type<Record<string, string>>().notNull(),
    content: jsonb("content").$type<GenerationContent>().notNull(),
    saved: boolean("saved").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("generation_user_idx").on(t.userId, t.createdAt),
    index("generation_friend_idx").on(t.friendId, t.kind),
  ],
);

/**
 * Lessons from licensed books (e.g. romance titles a publisher has agreed to share),
 * written as short insights in our own words. Messages can draw on them and credit the book.
 */
export const bookInsight = pgTable("book_insight", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookTitle: text("book_title").notNull(),
  author: text("author").notNull(),
  publisher: text("publisher"),
  themes: jsonb("themes").$type<string[]>().notNull().default([]),
  insight: text("insight").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Friend = typeof friend.$inferSelect;
export type Profile = typeof profile.$inferSelect;
export type Generation = typeof generation.$inferSelect;
export type BookInsight = typeof bookInsight.$inferSelect;

/** A logged conversation or check-in with a person, plus what Nkem suggested afterwards. */
export type CheckInSupport = {
  valueIdeas: { title: string; detail: string }[];
  followUp: string | null;
};

export const checkIn = pgTable(
  "check_in",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    friendId: uuid("friend_id")
      .notNull()
      .references(() => friend.id, { onDelete: "cascade" }),
    channel: text("channel").notNull(),
    mood: text("mood"),
    notes: text("notes"),
    support: jsonb("support").$type<CheckInSupport>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("check_in_friend_idx").on(t.friendId, t.createdAt),
    index("check_in_user_idx").on(t.userId, t.createdAt),
  ],
);

/** Something to remember to do for a person, usually suggested after a check-in. */
export const reminder = pgTable(
  "reminder",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    friendId: uuid("friend_id")
      .notNull()
      .references(() => friend.id, { onDelete: "cascade" }),
    checkInId: uuid("check_in_id").references(() => checkIn.id, { onDelete: "set null" }),
    text: text("text").notNull(),
    dueDate: text("due_date").notNull(), // YYYY-MM-DD (Accra is on GMT)
    done: boolean("done").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("reminder_user_idx").on(t.userId, t.done, t.dueDate)],
);

export type CheckIn = typeof checkIn.$inferSelect;
export type Reminder = typeof reminder.$inferSelect;
