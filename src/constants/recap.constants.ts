import type { PersonaId, PersonaText } from "@/types";

export const EXAMPLE_NAMES = ["torvalds", "gaearon", "sindresorhus", "antfu"];

export const COUNT_STEPS = [
  100, 500, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000,
];

export const PULL_STEPS = [10, 50, 100];

export const BREAK_DAYS = 14;

export const MAX_REPOS = 6;

export const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const BADGE_FAMILIES = [
  "contributions",
  "streak",
  "active",
  "burst",
  "merged",
  "outside",
  "repos",
  "years",
  "wins",
  "months",
];

export const BADGE_LABELS: Record<string, string> = {
  contributions: "contributions",
  streak: "day streak",
  active: "active days",
  burst: "in a day",
  merged: "PRs merged",
  outside: "projects helped",
  repos: "new repos",
  years: "years here",
  wins: "days won",
  months: "months won",
};

export const CARD_DIM = "#8d8d96";

export const CARD_LINE = "rgba(255,255,255,0.13)";

export const PERSONAS: Record<PersonaId, PersonaText> = {
  marathoner: {
    name: "The Marathoner",
    line: "You start, and you don’t stop.",
  },
  clockwork: { name: "The Clockwork", line: "Whatever the day, you show up." },
  owl: {
    name: "The Night Owl",
    line: "Your best code is written in the dark.",
  },
  lark: { name: "The Early Bird", line: "Shipped before most people wake up." },
  weekender: {
    name: "The Weekender",
    line: "Saturdays are for side projects.",
  },
  neighbour: {
    name: "The Good Neighbour",
    line: "You leave other people’s projects better.",
  },
  polyglot: { name: "The Polyglot", line: "One language was never enough." },
  sprinter: {
    name: "The Sprinter",
    line: "Quiet, quiet, then everything at once.",
  },
  builder: { name: "The Builder", line: "Steady work that adds up." },
  spark: { name: "The Spark", line: "Every big year starts small." },
};

export const TWIN_CANDIDATES = 2_000;

export const TWIN_CACHE_LIFE = { stale: 300, revalidate: 900, expire: 86_400 };

export const CARD_LIGHT = "#f4f4f5";

export const RECAP_FRESH_FOR = 60 * 60_000;

export const RECAP_USABLE_FOR = 24 * 60 * 60_000;

export const RECAP_RETRY_AFTER = 60_000;

export const REFRESH_WAIT = 2 * 60_000;
