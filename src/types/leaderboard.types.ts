import { PERIODS } from "@/constants";
import { ranking } from "@/lib/leaderboard/data";
import { ReactNode } from "react";

export type DayWinner = { id: number; names: string; count: number };

export type CalendarProps = {
  winners: Record<string, DayWinner>;
  date: string;
  today: string;
  picked: boolean;
};

export type Person = { id: number; login: string; name: string };

export type RankingRow = Person & {
  place: number;
  count: number;
  activeDays: number;
  daysWon: number;
  shape: number[];
};

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pages: number;
};

export type Winner = {
  start: string;
  people: Person[];
  count: number;
  field: number;
  total: number;
  over: boolean;
};

export type RawRow = Record<string, unknown>;

export type DayCommit = {
  sha: string;
  time: string;
  repo: string;
  message: string;
  url: string;
};

export type Period = (typeof PERIODS)[number];

export type SyncMember = {
  id: number;
  login: string;
  scope: string | null;
  scopeAt: number;
  syncedAt: number | null;
  syncedFrom: string | null;
};

export type DayCounts = { date: string; count: number }[];

export type RankingProps = {
  period: Period;
  date: string;
  me: Person | null;
  waiting: boolean;
  missing: number;
  pager: ReactNode;
  board: Awaited<ReturnType<typeof ranking>>;
};

export type PlaceProps = {
  row: RankingRow;
  index: number;
  mine: boolean;
  pinned: boolean;
  period: Period;
  commits?: DayCommit[];
};

export type HistoryProps = { period: Exclude<Period, "year">; items: Winner[] };
