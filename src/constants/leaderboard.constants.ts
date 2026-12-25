import type { Period } from "@/types";

export const PERIODS = ["day", "week", "month", "year"] as const;

export const MINUTE_MS = 60_000;

export const LOOKED_UP_FRESH_FOR = 24 * 60 * MINUTE_MS;

export const SYNC_CLAIM_FOR = 2 * MINUTE_MS;

export const SYNC_SCOPE_FOR = 24 * 60 * MINUTE_MS;

export const SYNC_BUDGET = 45_000;

export const COMMITS_PER_PAGE = 100;

export const MAX_COMMIT_PAGES = 10;

export const PERIOD_LABELS: Record<Period, string> = {
  day: "Day",
  week: "Week",
  month: "Month",
  year: "Year",
};

export const HISTORY_TITLES: Record<Exclude<Period, "year">, string> = {
  day: "Every day so far.",
  week: "Every week so far.",
  month: "Every month so far.",
};

export const BOARD_CACHE_LIFE = { stale: 30, revalidate: 300, expire: 3600 };

export const EXACT_VERSION_LIMIT = 500;

export const VERSION_WINDOW = 30_000;

export const SIGNED_FRESH_FOR = 3 * MINUTE_MS;

export const UNSIGNED_FRESH_FOR = 10 * MINUTE_MS;

export const SYNC_SELECT = {
  id: true,
  login: true,
  commitScope: true,
  commitScopeAt: true,
  commitsReadAt: true,
  commitsFrom: true,
} as const;
