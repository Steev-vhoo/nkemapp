import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";
import type { BookInsight, CheckIn, Friend, Profile } from "@/db/schema";
import { BUDGETS, CARE_STYLES, relationshipLabel, RELATIONSHIPS } from "./constants";

const MODEL = "claude-opus-5-5";

let client: Anthropic | null = null;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new AiError("The AI isn't set up yet. Add ANTHROPIC_API_KEY to the environment.");
  }
  client ??= new Anthropic();
  return client;
}

/** An error whose message is safe to show to the user. */
export class AiError extends Error {}

const SYSTEM = `You are Nkem, a warm relationship coach for people in Accra, Ghana. You help the user stay close to the people they care about: partners, friends, family and coworkers.

How you write:
- Natural Ghanaian English, the way a real person texts: warm, specific and sincere. Never cheesy, generic or greeting-card.
- You may use a light, widely understood Ghanaian expression (for example "chale" between friends) when it suits the relationship and vibe. Don't overdo it.
- Match the relationship. Romance and flirting are only for partners. Messages to family, friends and coworkers are never romantic.
- Use details from the profile naturally. Never invent facts about the person, such as shared memories, events or plans that the profile doesn't mention.
- Respect anything listed under "avoid".
- Write from the user's point of view, ready to send. No placeholders like [name].`;

function describePerson(f: Friend) {
  const rel = RELATIONSHIPS.find((r) => r.value === f.relationship)?.label ?? f.relationship;
  const care = CARE_STYLES.find((c) => c.value === f.careStyle);
  const budget = BUDGETS.find((b) => b.value === f.budget);
  const lines = [
    `Name: ${f.name}`,
    `Relationship: ${rel}${f.relationshipDetail ? ` (${f.relationshipDetail})` : ""}`,
    f.ageRange && `Age range: ${f.ageRange}`,
    f.area && `Lives in: ${f.area}, Accra`,
    f.howMet && `How they met: ${f.howMet}`,
    f.knownFor && `Known each other: ${f.knownFor}`,
    f.interests.length > 0 && `Loves: ${f.interests.join(", ")}`,
    care && `Feels cared for through: ${care.label} (${care.hint})`,
    f.commStyle && `Prefers to keep in touch by: ${f.commStyle}`,
    f.vibe && `Vibe: ${f.vibe}`,
    budget && `Usual budget for outings: ${budget.label} (${budget.hint})`,
    f.avoid && `Avoid: ${f.avoid}`,
    f.notes && `Other notes from the user: ${f.notes}`,
  ];
  return lines.filter(Boolean).join("\n");
}

function describeUser(p: Profile) {
  return [
    `Name: ${p.displayName}`,
    `Age range: ${p.ageRange}`,
    `Lives in: ${p.area}, Accra`,
    `Likes to keep in touch by: ${p.commStyle}`,
  ].join("\n");
}

function describeCheckIns(checkIns: CheckIn[]) {
  const withNotes = checkIns.filter((c) => c.notes?.trim());
  if (withNotes.length === 0) return "";
  const lines = withNotes.map((c) => {
    const days = Math.round((Date.now() - c.createdAt.getTime()) / 86_400_000);
    const when = days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
    return `- ${when} (${c.channel}${c.mood ? `, felt ${c.mood.toLowerCase()}` : ""}): ${c.notes!.trim()}`;
  });
  return `\n\n<recent_check_ins>\nWhat the user noted after recent conversations (newest first). Use these to be timely and specific, but don't overdo references to them.\n${lines.join("\n")}\n</recent_check_ins>`;
}

function context(p: Profile, f: Friend, checkIns: CheckIn[] = []) {
  return `<user>\n${describeUser(p)}\n</user>\n\n<person>\n${describePerson(f)}\n</person>${describeCheckIns(checkIns)}`;
}

async function ask<T extends z.ZodType>(schema: T, prompt: string): Promise<z.infer<T>> {
  try {
    const response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(schema) },
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
    });
    if (response.stop_reason === "refusal") {
      throw new AiError("Nkem couldn't write that one. Try a different occasion or tone.");
    }
    if (!response.parsed_output) {
      throw new AiError("Nkem got a bit tongue-tied. Please try again.");
    }
    return response.parsed_output;
  } catch (err) {
    if (err instanceof AiError) throw err;
    if (err instanceof Anthropic.RateLimitError) {
      throw new AiError("Nkem is very busy right now. Try again in a minute.");
    }
    if (err instanceof Anthropic.APIConnectionError) {
      throw new AiError("Couldn't reach the AI service. Check your connection and try again.");
    }
    if (err instanceof Anthropic.APIError) {
      console.error("[nkem] Claude API error", err.status, err.message);
      throw new AiError("Something went wrong on our side. Please try again.");
    }
    throw err;
  }
}

/* ---------- Friend summary ---------- */

export async function summarizeFriend(p: Profile, f: Friend) {
  const out = await ask(
    z.object({ summary: z.string() }),
    `${context(p, f)}

Write a short "at a glance" note about ${f.name} for the user's dashboard: one or two sentences, at most 30 words. Start with what they love, then how they like to be cared for or contacted. Don't start with their name and don't address the user. Example style: "Loves quiet evenings, jollof and old highlife. Feels most cared for through quality time and prefers voice notes."`,
  );
  return out.summary.trim();
}

/* ---------- Messages ---------- */

export async function generateMessages(args: {
  profile: Profile;
  friend: Friend;
  occasion: string;
  tone: string;
  insights: BookInsight[];
  checkIns?: CheckIn[];
}) {
  const { profile: p, friend: f, occasion, tone, insights, checkIns = [] } = args;
  const voiceNote = f.commStyle === "Voice notes";
  const insightBlock =
    insights.length > 0
      ? `

<book_insights>
These are lessons from romance and relationship books whose publisher has licensed them to Nkem. Where one genuinely fits this person and occasion, let it shape the idea behind one message, and set inspiredBy to "<Book title> by <Author>". Express the idea in your own fresh words: never quote or closely paraphrase the books. If none fit, set inspiredBy to null for every message.
${insights.map((i) => `- "${i.bookTitle}" by ${i.author}: ${i.insight}`).join("\n")}
</book_insights>`
      : "";

  const out = await ask(
    z.object({
      messages: z.array(
        z.object({ text: z.string(), inspiredBy: z.string().nullable() }),
      ),
    }),
    `${context(p, f, checkIns)}${insightBlock}

Write 3 different messages the user could send to ${f.name}.
Occasion: ${occasion}
Tone: ${tone}

- Each message takes a different angle; don't repeat the same idea three times.
- ${tone === "Short" ? "Keep each under 20 words." : tone === "Deep" ? "Keep each under 90 words." : "Keep each under 60 words."}
- ${voiceNote ? `${f.name} prefers voice notes, so write each as a short, natural script the user could say out loud.` : "Write them as text messages (WhatsApp style)."}
- No hashtags. At most one emoji per message, and only if it suits the vibe.${insights.length === 0 ? "\n- Set inspiredBy to null." : ""}`,
  );
  return out.messages.slice(0, 3).map((m) => ({
    text: m.text.trim(),
    inspiredBy: insights.length > 0 ? m.inspiredBy : null,
  }));
}

/* ---------- Questions ---------- */

export async function generateQuestions(args: {
  profile: Profile;
  friend: Friend;
  category: string;
  recent: string[];
  checkIns?: CheckIn[];
}) {
  const { profile: p, friend: f, category, recent, checkIns = [] } = args;
  const out = await ask(
    z.object({ questions: z.array(z.object({ text: z.string() })) }),
    `${context(p, f, checkIns)}

Suggest 5 questions the user can ask ${f.name} next time they talk, to grow closer.
Category: ${category} (${
      {
        Light: "easy, everyday conversation starters",
        Fun: "playful, would-you-rather or hypothetical questions",
        Deep: "meaningful questions about feelings, values and the relationship",
        Memories: "questions that bring back good shared or childhood memories",
        Future: "questions about hopes, dreams and plans",
      }[category] ?? category
    })

- Open questions only, never yes/no.
- Fit them to ${f.name}'s interests and to the relationship (${relationshipLabel(f.relationship, f.relationshipDetail)}).
- Each under 25 words.${recent.length > 0 ? `\n- Don't repeat or closely echo these recent questions:\n${recent.map((q) => `  - ${q}`).join("\n")}` : ""}`,
  );
  return out.questions.slice(0, 5).map((q) => q.text.trim());
}

/* ---------- Date / hangout ideas ---------- */

export async function generateIdeas(args: {
  profile: Profile;
  friend: Friend;
  budget: string;
  when: string;
  setting: string;
  recent: string[];
  checkIns?: CheckIn[];
}) {
  const { profile: p, friend: f, budget, when, setting, recent, checkIns = [] } = args;
  const isPartner = f.relationship === "partner";
  const b = BUDGETS.find((x) => x.value === budget) ?? BUDGETS[1];
  const out = await ask(
    z.object({
      ideas: z.array(
        z.object({
          title: z.string(),
          why: z.string(),
          cost: z.enum(["₵", "₵₵", "₵₵₵"]),
          duration: z.string(),
          setting: z.enum(["Indoor", "Outdoor"]),
          area: z.string(),
        }),
      ),
    }),
    `${context(p, f, checkIns)}

Suggest 4 ${isPartner ? "date ideas for the user and their partner" : `hangout ideas for the user and ${f.name}`} in or around Accra.
Budget: ${b.label} (${b.hint}). ₵ is cheap or free, ₵₵ is mid-range, ₵₵₵ is a treat. Stay at or below this budget.
When: ${when}
Setting: ${setting}

- Base each idea on what ${f.name} loves and how they like to be cared for, and say why in "why" (one sentence, under 20 words).
- Use real, well-known kinds of places and neighbourhoods in and around Accra (for example a beach at Labadi, a stroll in Osu, a drive up to Aburi). Don't invent specific business names, prices or opening hours.
- "title" under 8 words. "duration" like "2 hrs" or "Evening". "area" is the neighbourhood or "Home".
- Mix it up: not all food, not all outings.${recent.length > 0 ? `\n- Don't repeat these recent ideas: ${recent.join("; ")}` : ""}`,
  );
  return out.ideas.slice(0, 4);
}

/* ---------- After a check-in ---------- */

export async function generateCheckInSupport(args: {
  profile: Profile;
  friend: Friend;
  channel: string;
  mood: string | null;
  notes: string;
  earlier: CheckIn[];
  today: string; // e.g. "Saturday 28 November 2026"
}) {
  const { profile: p, friend: f, channel, mood, notes, earlier, today } = args;
  const out = await ask(
    z.object({
      valueIdeas: z.array(z.object({ title: z.string(), detail: z.string() })),
      reminders: z.array(z.object({ text: z.string(), dueInDays: z.number() })),
      followUp: z.string().nullable(),
    }),
    `${context(p, f, earlier)}

The user just checked in with ${f.name}. Today is ${today}.
How they connected: ${channel}
How it felt: ${mood ?? "not said"}
What they talked about, in the user's words:
<notes>
${notes}
</notes>

Help the user be genuinely valuable to ${f.name} after this conversation.

1. valueIdeas: 3 concrete, doable ways to show up for ${f.name} in the coming days, based on what was said and how ${f.name} likes to be cared for. Practical and specific to Accra life, not generic advice. "title" under 8 words; "detail" one or two sentences on what exactly to do.
2. reminders: 1 to 3 things worth remembering to follow up on, each with when to do it. "text" starts with a verb and names ${f.name} (e.g. "Ask Efua how the interview went"). "dueInDays" is a whole number of days from today (0 = today). If the notes mention a date or event, time the reminder for just after it. If nothing in the notes needs following up, return an empty list rather than inventing something.
3. followUp: one short message the user could send later today or tomorrow to show they listened, or null if a message wouldn't fit.

Only use what the notes and profile say. Don't invent events, names or details. If the conversation was tense, prioritise care and repair over plans.`,
  );
  return {
    valueIdeas: out.valueIdeas.slice(0, 3),
    reminders: out.reminders
      .slice(0, 3)
      .map((r) => ({ text: r.text.trim(), dueInDays: Math.min(90, Math.max(0, Math.round(r.dueInDays))) })),
    followUp: out.followUp?.trim() || null,
  };
}
