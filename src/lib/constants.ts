export const RELATIONSHIPS = [
  { value: "partner", label: "Partner / spouse", short: "Partner" },
  { value: "close_friend", label: "Close friend", short: "Friend" },
  { value: "family", label: "Family", short: "Family" },
  { value: "coworker", label: "Coworker", short: "Coworker" },
  { value: "new", label: "Someone new", short: "New" },
] as const;

export type Relationship = (typeof RELATIONSHIPS)[number]["value"];

export const RELATIONSHIP_FILTERS = [
  { value: "all", label: "All" },
  { value: "partner", label: "Partner" },
  { value: "friends", label: "Friends" },
  { value: "family", label: "Family" },
  { value: "coworker", label: "Work" },
] as const;

export function relationshipLabel(value: string, detail?: string | null) {
  if (detail?.trim()) return detail.trim();
  return RELATIONSHIPS.find((r) => r.value === value)?.short ?? "Friend";
}

export function ideasLabel(relationship: string) {
  return relationship === "partner" ? "Date ideas" : "Hangout ideas";
}

export const AGE_RANGES = ["Under 18", "18–24", "25–34", "35–44", "45–54", "55+"];

export const AREAS = [
  "Osu",
  "East Legon",
  "Airport Residential",
  "Cantonments",
  "Labone",
  "Spintex",
  "Tema",
  "Madina",
  "Adenta",
  "Dansoman",
  "Achimota",
  "Dzorwulu",
  "Kasoa",
  "Haatso",
  "Lapaz",
  "Teshie / Nungua",
  "Outside Accra",
];

export const KNOWN_FOR = ["Less than a year", "1–3 years", "3–10 years", "10+ years"];

export const INTEREST_SUGGESTIONS = [
  "Football",
  "Music",
  "Afrobeats",
  "Highlife",
  "Church",
  "Cooking",
  "Food spots",
  "Beach",
  "Movies",
  "Reading",
  "Fashion",
  "Fitness",
  "Travel",
  "Art",
  "Business",
  "Gaming",
  "Dancing",
  "Nature",
];

export const CARE_STYLES = [
  { value: "words", label: "Kind words", hint: "Compliments, encouragement, \"I appreciate you\"" },
  { value: "time", label: "Quality time", hint: "Undivided attention, doing things together" },
  { value: "gifts", label: "Thoughtful gifts", hint: "Small surprises that show you remembered" },
  { value: "acts", label: "Helping out", hint: "Running an errand, taking something off their plate" },
  { value: "touch", label: "Hugs & closeness", hint: "Physical affection, being close" },
];

export const COMM_STYLES = ["Texts", "Voice notes", "Calls", "In person"];

export const VIBES = ["Playful", "Earnest", "A bit of both"];

export const BUDGETS = [
  { value: "low", label: "₵", hint: "Keep it cheap", short: "Cheap" },
  { value: "mid", label: "₵₵", hint: "Mid-range", short: "Mid" },
  { value: "high", label: "₵₵₵", hint: "Treat", short: "Treat" },
];

export const OCCASIONS: Record<string, string[]> = {
  partner: ["Just checking in", "Good morning", "Good night", "Missing you", "Anniversary", "Birthday", "Sorry", "Congrats", "Encouragement"],
  default: ["Just checking in", "Long time no talk", "Birthday", "Congrats", "Thank you", "Sorry", "Encouragement", "Condolences"],
};

export function occasionsFor(relationship: string) {
  return OCCASIONS[relationship] ?? OCCASIONS.default;
}

export const TONES = ["Sweet", "Playful", "Deep", "Short"];

export const CHANNELS = ["Call", "Text", "Voice note", "In person", "Video call"] as const;
export const MOODS = ["Great", "Good", "Okay", "Tense"] as const;

export const QUESTION_CATEGORIES = ["Light", "Fun", "Deep", "Memories", "Future"];

export const IDEA_WHEN = ["Weekday evening", "Weekend", "Any time"];
export const IDEA_SETTING = ["Any", "Indoor", "Outdoor"];

export const COLOURS = ["pink", "blue", "yellow", "green"] as const;
export type Colour = (typeof COLOURS)[number];

/** Static class names per person colour (Tailwind needs to see full class strings). */
export const COLOUR_STYLES: Record<Colour, { soft: string; text: string; solid: string; squiggle: string }> = {
  pink: { soft: "bg-pink-soft", text: "text-pink-dark", solid: "bg-pink", squiggle: "#FFB3CF" },
  blue: { soft: "bg-blue-soft", text: "text-blue-dark", solid: "bg-blue-deep", squiggle: "#B9CEFF" },
  yellow: { soft: "bg-yellow-soft", text: "text-yellow-dark", solid: "bg-yellow-dark", squiggle: "#FFD978" },
  green: { soft: "bg-green-soft", text: "text-green-dark", solid: "bg-green-dark", squiggle: "#A6E3BF" },
};

export function colourStyle(colour: string) {
  return COLOUR_STYLES[(COLOURS as readonly string[]).includes(colour) ? (colour as Colour) : "pink"];
}

export const CATEGORY_STYLES: Record<string, string> = {
  Light: "bg-yellow-soft text-yellow-dark",
  Fun: "bg-orange-soft text-orange-dark",
  Deep: "bg-blue-soft text-blue-dark",
  Memories: "bg-green-soft text-green-dark",
  Future: "bg-pink-soft text-pink-dark",
};

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
