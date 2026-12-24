import { connection } from "next/server";
import { cache } from "react";
import {
  getCalendar, getCommits, getProfile, getPulls, getRepos,
  type Commits, type Day, type Profile, type Pulls, type Repo,
} from "./github";
import { findMilestones, summarize, type Milestone, type Stats } from "./milestones";
import { isUsername } from "./username";

export const FIRST_YEAR = 2008;

export type Year = {
  year: number;
  profile: Profile;
  days: Day[];
  stats: Stats;
  previousTotal: number | null;
  /** Last year's total up to the same date, so an unfinished year compares fairly. */
  previousSameSpan: number | null;
  previousWeeks: Stats["weeks"] | null;
  milestones: Milestone[];
  repos: Repo[] | null;
  pulls: Pulls | null;
  commits: Commits | null;
  years: number[];
};

export type YearResult =
  | { ok: true; data: Year }
  | { ok: false; reason: "missing" | "organization" | "limited" | "failed" | "bad-year" };

/** Deduplicated per request, so metadata and page share one load. */
export const loadYear = cache(async (username: string, yearText: string): Promise<YearResult> => {
  await connection(); // "now" below is the visitor's, never the build's
  const login = username.toLowerCase();
  const year = Number(yearText);
  const thisYear = new Date().getUTCFullYear();
  if (!/^\d{4}$/.test(yearText) || year < FIRST_YEAR || year > thisYear) {
    return { ok: false, reason: "bad-year" };
  }
  if (!isUsername(login)) return { ok: false, reason: "missing" };

  const [profile, calendar] = await Promise.all([getProfile(login), getCalendar(login, year)]);
  if (profile.ok && profile.data.kind === "Organization") {
    return { ok: false, reason: "organization" };
  }
  if (!profile.ok && profile.reason === "missing") return { ok: false, reason: "missing" };
  if (!calendar.ok) return calendar;

  const [previous, repos, pulls] = await Promise.all([
    year > FIRST_YEAR ? getCalendar(login, year - 1) : null,
    getRepos(login),
    getPulls(login, year),
  ]);

  const outside = new Map<string, number>();
  for (const { repo } of pulls.ok ? pulls.data.earliest : []) {
    if (!repo.toLowerCase().startsWith(`${login}/`)) outside.set(repo, (outside.get(repo) ?? 0) + 1);
  }
  const contributedTo = [...outside].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([repo]) => repo);
  const commits = await getCommits(login, year, contributedTo);

  const days = calendar.data;
  const lastDay = days[days.length - 1].date.slice(5);
  const previousDays = previous?.ok ? previous.data : null;
  const sum = (list: Day[]) => list.reduce((total, day) => total + day.count, 0);
  const previousTotal = previousDays && sum(previousDays);

  // Everything but the calendar is optional: the page still works when search is limited.
  const known: Profile = profile.ok
    ? profile.data
    : {
        login: username,
        name: username,
        avatar: `https://github.com/${login}.png`,
        kind: "User",
        createdAt: null,
      };
  const joined = known.createdAt ? Number(known.createdAt.slice(0, 4)) : thisYear - 4;
  const parts = {
    profile: known,
    repos: repos.ok ? repos.data : null,
    pulls: pulls.ok ? pulls.data : null,
    commits: commits.ok ? commits.data : null,
    previousTotal,
  };

  return {
    ok: true,
    data: {
      ...parts,
      year,
      days,
      stats: summarize(days),
      previousSameSpan:
        previousDays && sum(previousDays.filter((day) => day.date.slice(5) <= lastDay)),
      previousWeeks: previousTotal ? summarize(previousDays!).weeks : null,
      milestones: findMilestones({ ...parts, login, year, days }),
      years: Array.from({ length: thisYear - joined + 1 }, (_, i) => thisYear - i),
    },
  };
});
