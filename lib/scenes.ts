import type { Badge } from "./badges.ts";
import type { Commits, Day, Profile, Pulls, Repo } from "./github.ts";
import type { Stats } from "./milestones.ts";
import { dayOfYear, longDate, longMonth, number } from "./dates.ts";

export type Row = { label: string; value: number };
/** What stands beside the words: a short ranking, or the badges themselves. */
export type Extra =
  | { kind: "rows"; rows: Row[] }
  | { kind: "badges"; badges: { id: string; family: number; level: number; value: number; unit: string }[] };

/** One shot of the recap film: a single fact, and what the camera and the lines do for it. */
export type Scene = {
  id: string;
  /** The big words. A number counts up to itself. */
  big: string | number;
  line: string;
  camera: "rise" | "wide" | "high" | "track" | "macro" | "near" | "front" | "flat";
  /** Which days light up, as inclusive index pairs. */
  lit: [number, number][];
  /** "groups" gathers the lines into one block per entry in `groups`, as tall as its amount. */
  shape: "days" | "groups" | "grid";
  groups?: number[];
  extra?: Extra;
};

type Input = {
  profile: Profile; year: number; days: Day[]; stats: Stats; commits: Commits | null; pulls: Pulls | null; repos: Repo[] | null;
  badges: Badge[];
};

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Every badge family, in the order its seal was designed. */
export const FAMILIES = ["contributions", "streak", "active", "burst", "merged", "outside", "repos", "years", "wins", "months"];

/** Badge names short enough for one line under a seal. */
const SHORT: Record<string, string> = {
  contributions: "contributions", streak: "day streak", active: "active days", burst: "in a day", merged: "PRs merged",
  outside: "projects helped", repos: "new repos", years: "years here", wins: "days won", months: "months won",
};

export const top = (rows: Row[], limit: number) => rows.filter(({ value }) => value > 0).sort((a, b) => b.value - a.value).slice(0, limit);

/** Commits per language, going by the main language of each repository they own. */
export function languageRows(commits: Commits | null, repos: Repo[] | null): Row[] {
  const languages = new Map(repos?.map((repo) => [repo.fullName, repo.language]));
  const totals = new Map<string, number>();
  for (const { repo, commits: count } of commits?.byRepo ?? []) {
    const language = languages.get(repo);
    if (language) totals.set(language, (totals.get(language) ?? 0) + count);
  }
  return [...totals].map(([label, value]) => ({ label, value }));
}

const clock = (hour: number) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

export function findScenes({ profile, year, days, stats, commits, pulls, repos, badges }: Input): Scene[] {
  const end = days.length - 1;
  const all: [number, number][] = [[0, end]];
  const scenes: Scene[] = [
    { id: "open", big: profile.name.length <= 22 ? profile.name : profile.login, line: `${year} on GitHub`, camera: "rise", lit: [], shape: "days" },
  ];
  if (!stats.total) {
    scenes.push({ id: "quiet", big: "A quiet year", line: "No public contributions yet", camera: "wide", lit: [], shape: "days" });
    return scenes;
  }

  scenes.push({ id: "total", big: stats.total, line: "contributions", camera: "wide", lit: all, shape: "days" });

  /** The lines that make up one block when they are gathered into `size` of them. */
  const block = (index: number, size: number): [number, number][] => {
    const share = days.length / size;
    return [[Math.ceil(index * share), Math.min(end, Math.ceil((index + 1) * share) - 1)]];
  };
  const active: [number, number][] = [];
  days.forEach((day, i) => {
    if (!day.count) return;
    const last = active.at(-1);
    if (last && last[1] === i - 1) last[1] = i;
    else active.push([i, i]);
  });
  const average = Math.round(stats.total / stats.activeDays);
  scenes.push({ id: "active", big: stats.activeDays, line: `active days, with ${number(average)} contributions on a typical one`, camera: "high", lit: active, shape: "days" });

  if (stats.streak && stats.streak.days >= 3) {
    const { from, to, days: length } = stats.streak;
    scenes.push({ id: "streak", big: length, line: `days in a row, ${longDate(from)} to ${longDate(to)}`, camera: "track", lit: [[dayOfYear(from), dayOfYear(to)]], shape: "days" });
  }
  if (stats.busiestDay && stats.busiestDay.count > 1) {
    const at = dayOfYear(stats.busiestDay.date);
    scenes.push({ id: "burst", big: stats.busiestDay.count, line: `in a single day, ${longDate(stats.busiestDay.date)}`, camera: "macro", lit: [[at, at]], shape: "days",
      extra: {
        kind: "rows",
        rows: top(days.map(({ date, count }) => ({ label: longDate(date), value: count })), 5),
      },
    });
  }
  const { month, count } = stats.busiestMonth;
  const first = days.findIndex((day) => Number(day.date.slice(5, 7)) === month + 1);
  const last = days.findLastIndex((day) => Number(day.date.slice(5, 7)) === month + 1);
  scenes.push({ id: "month", big: longMonth(days[first].date), line: `was the busiest month, with ${number(count)}`, camera: "near", lit: [[first, last]], shape: "days" });

  const weekday = stats.byWeekday.indexOf(Math.max(...stats.byWeekday));
  scenes.push({
    id: "weekday", big: `${WEEKDAYS[weekday]}s`, line: `are the most active, with ${number(stats.byWeekday[weekday])} contributions`, camera: "front",
    lit: block(weekday, 7), shape: "groups", groups: stats.byWeekday,
  });
  if (commits?.byHour && commits.sampled >= 20) {
    const hour = commits.byHour.indexOf(Math.max(...commits.byHour));
    scenes.push({
      id: "hour", big: clock(hour), line: "is when most commits land", camera: "front",
      lit: block(hour, 24), shape: "groups", groups: commits.byHour,
    });
  }
  const projects = top((commits?.byRepo ?? []).map(({ repo, commits: value }) => ({ label: repo.split("/")[1], value })), 5);
  if (projects.length > 1) {
    scenes.push({
      id: "projects", big: projects[0].label, line: `got the most commits, ${number(projects[0].value)} in public`, camera: "high", lit: [], shape: "days",
      extra: { kind: "rows", rows: projects },
    });
  }
  const languages = top(languageRows(commits, repos), 5);
  if (languages.length > 0) {
    scenes.push({
      id: "languages", big: languages[0].label, line: "was the language of the year", camera: "wide", lit: [], shape: "days",
      extra: languages.length > 1 ? { kind: "rows", rows: languages } : undefined,
    });
  }
  if (pulls && pulls.merged > 0) {
    scenes.push({ id: "pulls", big: pulls.merged, line: `${pulls.merged === 1 ? "pull request" : "pull requests"} merged, from ${number(pulls.total)} opened`, camera: "track", lit: all, shape: "days" });
  }
  const earned = badges.filter((badge) => badge.tier !== null);
  if (earned.length > 0) {
    scenes.push({
      id: "badges", big: earned.length, line: earned.length === 1 ? "badge earned" : "badges earned", camera: "high", lit: [], shape: "days",
      extra: {
        kind: "badges",
        badges: earned.map(({ id, level, tier }) => ({ id, family: FAMILIES.indexOf(id), level, value: tier!, unit: SHORT[id] })),
      },
    });
  }
  scenes.push({
    id: "grid", big: `That was ${year}`, line: "one square for every day", camera: "flat", shape: "grid", lit: all,
  });
  return scenes;
}
