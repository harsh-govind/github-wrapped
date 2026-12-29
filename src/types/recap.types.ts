import type { Commits, Day, Profile, Pulls, Repo } from "@/types";

export type HeatmapProps = {
  year: number;
  days: Day[];
  scattered?: boolean;
};

export type LookupProps = { autoFocus?: boolean };

export type RoadmapProps = { milestones: Milestone[] };

export type SealProps = {
  family: number;
  level: number;
  value: number;
  earned: boolean;
};

export type LookupState = { error: string; value: string } | null;

export type CompareState = { error: string; a: string; b: string } | null;

export type Badge = {
  id: string;
  unit: string;
  value: number;
  tier: number | null;
  level: number;
  next: number | null;
  earnedOn: string | null;
};

export type BadgeInput = {
  login: string;
  year: number;
  days: Day[];
  stats: Stats;
  profile: Profile;
  pulls: Pulls | null;
  repos: Repo[] | null;
  race: { daysWon: number; monthsWon: number } | null;
};

export type Year = {
  year: number;
  profile: Profile;
  days: Day[];
  stats: Stats;
  milestones: Milestone[];
  repos: Repo[] | null;
  pulls: Pulls | null;
  commits: Commits | null;
};

export type YearResult =
  | { ok: true; data: Year; isSaved: boolean; loadedAt: Date }
  | { ok: false; reason: "missing" | "organization" | "limited" | "failed" };

export type RecapParts = Pick<
  Year,
  "profile" | "days" | "repos" | "pulls" | "commits"
>;

export type SavedRecap = { parts: RecapParts; savedAt: Date };

export type MilestoneKind =
  "contributions" | "code" | "repositories" | "rhythm";

export type Milestone = {
  id: string;
  date: string;
  kind: MilestoneKind;
  title: string;
  detail?: string;
  url?: string;
};

export type Span = { from: string; to: string; days: number };

export type Stats = {
  total: number;
  activeDays: number;
  daysSoFar: number;
  streak: Span | null;
  busiestDay: Day | null;
  busiestMonth: { month: number; count: number };
  byMonth: number[];
  byWeekday: number[];
  weeks: { from: string; to: string; count: number }[];
};

export type MilestoneInput = {
  login: string;
  year: number;
  days: Day[];
  profile: Profile | null;
  repos: Repo[] | null;
  pulls: Pulls | null;
  commits: Commits | null;
};

export type ExtraRow = { label: string; value: number };

export type Extra =
  | { kind: "rows"; rows: ExtraRow[] }
  | {
      kind: "badges";
      badges: {
        id: string;
        family: number;
        level: number;
        value: number;
        unit: string;
      }[];
    };

export type Scene = {
  id: string;
  big: string | number;
  line: string;
  camera:
    "rise" | "wide" | "high" | "track" | "macro" | "near" | "front" | "flat";
  lit: [number, number][];
  shape: "days" | "groups" | "grid";
  groups?: number[];
  extra?: Extra;
};

export type SceneInput = {
  profile: Profile;
  year: number;
  days: Day[];
  stats: Stats;
  commits: Commits | null;
  pulls: Pulls | null;
  repos: Repo[] | null;
  badges: Badge[];
};

export type Band = { path: string; copies: number; turn: number };

export type RecapProblem = Extract<YearResult, { ok: false }>["reason"];

export type BadgesProps = { badges: Badge[] };

export type DetailsProps = { data: Year };

export type ProblemProps = { username: string; reason: RecapProblem };

export type CornersProps = { width: number; height: number };

export type PersonaId =
  | "marathoner"
  | "clockwork"
  | "owl"
  | "lark"
  | "weekender"
  | "neighbour"
  | "polyglot"
  | "sprinter"
  | "builder"
  | "spark";

export type PersonaText = { name: string; line: string };

export type Persona = PersonaText & { reason: string };

export type Rhythm = {
  id: number;
  login: string;
  months: number[];
  weekdays: number[];
  total: number;
};

export type Twin = {
  id: number;
  login: string;
  total: number;
  match: number;
  shared: string;
};

export type TypeAndTwinProps = { data: Year };

export type CardTheme = { name: string; accent: string; levels: string[] };

export type RefreshState = { message: string; isError: boolean } | null;

export type OwnerPanelProps = { id: number | null; login: string };
