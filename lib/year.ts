import { connection } from "next/server";
import { cache } from "react";
import { outsideRepos } from "./api";
import { YEAR } from "./edition";
import {
  getActivity, getCalendar, getCommits, getProfile, getRepos,
  type Commits, type Day, type Profile, type Pulls, type Repo,
} from "./github";
import { findMilestones, summarize, type Milestone, type Stats } from "./milestones";
import { isUsername } from "./username";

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
  | { ok: true; data: Year }
  | { ok: false; reason: "missing" | "organization" | "limited" | "failed" };

/** Deduplicated per request, so metadata and page share one load. */
export const loadYear = cache(async (username: string): Promise<YearResult> => {
  await connection(); // the calendar stops at the visitor's today, never the build's
  const login = username.toLowerCase();
  if (!isUsername(login)) return { ok: false, reason: "missing" };

  const [profile, calendar] = await Promise.all([getProfile(login), getCalendar(login, YEAR)]);
  if (profile.ok && profile.data.kind === "Organization") return { ok: false, reason: "organization" };
  if (!profile.ok && profile.reason === "missing") return { ok: false, reason: "missing" };
  if (!calendar.ok) return calendar;

  const [repos, activity] = await Promise.all([getRepos(login), getActivity(login, YEAR)]);
  const pulls = activity.ok ? activity.data.pulls : null;
  const contributedTo = outsideRepos(login, pulls?.earliest.map((pull) => pull.repo) ?? [], 5);
  const commits = await getCommits(login, YEAR, contributedTo, activity.ok ? activity.data.byRepo : null);

  // Everything but the calendar is optional: the page still works when search is limited.
  const known: Profile = profile.ok
    ? profile.data
    : { id: null, login: username, name: username, avatar: `https://github.com/${login}.png`, kind: "User", createdAt: null };
  const days = calendar.data;
  const parts = {
    profile: known, pulls,
    repos: repos.ok ? repos.data : null,
    commits: commits.ok ? commits.data : null,
  };
  return {
    ok: true,
    data: { ...parts, year: YEAR, days, stats: summarize(days), milestones: findMilestones({ ...parts, login, year: YEAR, days }) },
  };
});
