import {
  dayOfYear,
  longDate,
  longMonth,
  number,
  plural,
  weekday,
} from "@/lib/utils/dates";
import type {
  Day,
  Milestone,
  MilestoneInput,
  Pulls,
  Span,
  Stats,
} from "@/types";
import { BREAK_DAYS, COUNT_STEPS, MAX_REPOS, PULL_STEPS } from "@/constants";

export function summarize(days: Day[]): Stats {
  const byMonth = new Array<number>(12).fill(0);
  const byWeekday = new Array<number>(7).fill(0);
  const weeks: Stats["weeks"] = [];
  let total = 0;
  let activeDays = 0;
  let busiestDay: Day | null = null;
  let streak: Span | null = null;
  let run: Span | null = null;

  for (const day of days) {
    total += day.count;
    byMonth[Number(day.date.slice(5, 7)) - 1] += day.count;
    byWeekday[weekday(day.date)] += day.count;

    const week = Math.floor(dayOfYear(day.date) / 7);
    weeks[week] ??= { from: day.date, to: day.date, count: 0 };
    weeks[week].to = day.date;
    weeks[week].count += day.count;

    if (day.count === 0) {
      run = null;
      continue;
    }
    activeDays++;
    if (!busiestDay || day.count > busiestDay.count) busiestDay = day;
    run = run
      ? { from: run.from, to: day.date, days: run.days + 1 }
      : { from: day.date, to: day.date, days: 1 };
    if (!streak || run.days > streak.days) streak = run;
  }

  const count = Math.max(...byMonth);
  return {
    total,
    activeDays,
    daysSoFar: days.length,
    streak,
    busiestDay,
    busiestMonth: { month: byMonth.indexOf(count), count },
    byMonth,
    byWeekday,
    weeks,
  };
}

function longestBreak(days: Day[]): { days: number; back: string } | null {
  let last: string | null = null;
  let longest: { days: number; back: string } | null = null;
  for (const { date, count } of days) {
    if (count === 0) continue;
    const quiet = last ? dayOfYear(date) - dayOfYear(last) - 1 : 0;
    if (quiet >= BREAK_DAYS && quiet > (longest?.days ?? 0))
      longest = { days: quiet, back: date };
    last = date;
  }
  return longest;
}

export function findMilestones(input: MilestoneInput): Milestone[] {
  const { login, year, days, profile, repos, pulls, commits } = input;
  const found: Milestone[] = [];
  const inYear = (date: string | null | undefined) =>
    date?.startsWith(`${year}-`) ?? false;

  const stats = summarize(days);
  const firstActive = days.find((day) => day.count > 0);
  if (firstActive) {
    found.push({
      id: "first-contribution",
      date: firstActive.date,
      kind: "contributions",
      title: "First contribution of the year",
      detail: `${plural(firstActive.count, "contribution")} that day`,
    });
  }

  let running = 0;
  for (const { date, count } of days) {
    const before = running;
    running += count;
    const step = COUNT_STEPS.findLast(
      (mark) => before < mark && running >= mark,
    );
    if (step) {
      found.push({
        id: `contributions-${step}`,
        date,
        kind: "contributions",
        title: `${number(step)} contributions`,
        detail: `Day ${dayOfYear(date) + 1} of the year`,
      });
    }
  }

  if (stats.busiestDay && stats.busiestDay.count > 1) {
    const { date, count } = stats.busiestDay;
    found.push({
      id: "busiest-day",
      date,
      kind: "contributions",
      title: `Busiest day: ${plural(count, "contribution")}`,
      detail:
        stats.activeDays > 1
          ? `An average active day had ${number(Math.round(stats.total / stats.activeDays))}`
          : undefined,
    });
  }

  if (commits?.first) {
    found.push({
      id: "first-commit",
      date: commits.first.date,
      kind: "code",
      title: "First commit",
      detail: `${commits.first.message} in ${commits.first.repo}`,
      url: commits.first.url,
    });
  }

  if (pulls) {
    const own = `${login.toLowerCase()}/`;
    const describe = (pull: Pulls["earliest"][number]) =>
      `${pull.title} in ${pull.repo}`;
    const [first] = pulls.earliest;
    const outside = pulls.earliest.find(
      (pull) => !pull.repo.toLowerCase().startsWith(own),
    );
    const merged = pulls.earliest
      .filter((pull) => inYear(pull.mergedAt))
      .sort((a, b) => a.mergedAt!.localeCompare(b.mergedAt!))[0];

    if (first) {
      found.push({
        id: "first-pull",
        date: first.createdAt,
        kind: "code",
        title:
          first === outside
            ? "First pull request, to someone else's project"
            : "First pull request",
        detail: describe(first),
        url: first.url,
      });
    }
    if (outside && outside !== first) {
      found.push({
        id: "first-outside-pull",
        date: outside.createdAt,
        kind: "code",
        title: "First pull request to someone else's project",
        detail: describe(outside),
        url: outside.url,
      });
    }
    if (merged) {
      found.push({
        id: "first-merge",
        date: merged.mergedAt!,
        kind: "code",
        title: "First pull request merged",
        detail: describe(merged),
        url: merged.url,
      });
    }
    for (const step of PULL_STEPS) {
      const pull = pulls.earliest[step - 1];
      if (!pull) break;
      found.push({
        id: `pulls-${step}`,
        date: pull.createdAt,
        kind: "code",
        title: `${step}th pull request`,
        detail: describe(pull),
        url: pull.url,
      });
    }
  }

  const created = (repos ?? []).filter(
    (repo) => !repo.fork && inYear(repo.createdAt),
  );
  for (const repo of created
    .toSorted((a, b) => b.stars - a.stars)
    .slice(0, MAX_REPOS)) {
    const stars = plural(repo.stars, "star");
    found.push({
      id: `repo-${repo.fullName.split("/")[1].toLowerCase()}`,
      date: repo.createdAt,
      kind: "repositories",
      title: `Created ${repo.fullName.split("/")[1]}`,
      detail: repo.description
        ? repo.description + (repo.stars ? ` (${stars})` : "")
        : repo.stars
          ? stars
          : undefined,
      url: repo.url,
    });
  }

  if (stats.streak && stats.streak.days >= 5) {
    found.push({
      id: "longest-streak",
      date: stats.streak.to,
      kind: "rhythm",
      title: `Longest streak: ${stats.streak.days} days`,
      detail: `${longDate(stats.streak.from)} to ${longDate(stats.streak.to)}`,
    });
  }
  const rest = longestBreak(days);
  if (rest) {
    found.push({
      id: "back-from-break",
      date: rest.back,
      kind: "rhythm",
      title: `Back after ${rest.days} days away`,
      detail: "The longest break of the year",
    });
  }
  const age = profile?.createdAt
    ? year - Number(profile.createdAt.slice(0, 4))
    : 0;
  const lastDay = days.at(-1)?.date ?? "";
  if (profile?.createdAt && age >= 0) {
    let date = `${year}${profile.createdAt.slice(4)}`;
    if (
      date.endsWith("02-29") &&
      new Date(Date.UTC(year, 1, 29)).getUTCMonth() !== 1
    ) {
      date = `${year}-02-28`;
    }
    if (date <= lastDay) {
      found.push({
        id: "anniversary",
        date,
        kind: "rhythm",
        title: age === 0 ? "Joined GitHub" : `${plural(age, "year")} on GitHub`,
      });
    }
  }

  return found.sort((a, b) => a.date.localeCompare(b.date));
}

export const monthName = (month: number) =>
  longMonth(`2024-${String(month + 1).padStart(2, "0")}-01`);
