import type { Day, RankingRow } from "@/types";

export type FeaturedDeveloper = { login: string; known: string };

export type Featured = FeaturedDeveloper & {
  id: number;
  count: number;
  shape: number[];
};

export type Faq = { question: string; answer: string };

export type BoardTotals = {
  days: Day[];
  total: number;
  developers: number;
  busiest: { date: string; count: number };
  weekday: string;
  weekendShare: number;
};

export type WallProps = { rows: Pick<RankingRow, "id" | "login" | "count">[] };
