import { connection } from "next/server";
import { cache } from "react";
import { outsideRepos } from "@/lib/github/client";
import {
  getActivity,
  getCalendar,
  getCommits,
  getProfile,
  getRepos,
} from "@/lib/github/data";
import { findMilestones, summarize } from "@/lib/recap/milestones";
import { isUsername } from "@/lib/github/username";
import type { Profile, YearResult } from "@/types";
import { YEAR } from "@/constants";

export const loadYear = cache(async (username: string): Promise<YearResult> => {
  await connection();
  const login = username.toLowerCase();
  if (!isUsername(login)) return { ok: false, reason: "missing" };

  const details = Promise.all([getRepos(login), getActivity(login, YEAR)]);
  const [profile, calendar] = await Promise.all([
    getProfile(login),
    getCalendar(login, YEAR),
  ]);
  if (profile.ok && profile.data.kind === "Organization")
    return { ok: false, reason: "organization" };
  if (!profile.ok && profile.reason === "missing")
    return { ok: false, reason: "missing" };
  if (!calendar.ok) return calendar;

  const [repos, activity] = await details;
  const pulls = activity.ok ? activity.data.pulls : null;
  const contributedTo = outsideRepos(
    login,
    pulls?.earliest.map((pull) => pull.repo) ?? [],
    5,
  );
  const commits = await getCommits(
    login,
    YEAR,
    contributedTo,
    activity.ok ? activity.data.byRepo : null,
  );

  const known: Profile = profile.ok
    ? profile.data
    : {
        id: null,
        login: username,
        name: username,
        avatar: `https://github.com/${login}.png`,
        kind: "User",
        createdAt: null,
      };
  const days = calendar.data;
  const parts = {
    profile: known,
    pulls,
    repos: repos.ok ? repos.data : null,
    commits: commits.ok ? commits.data : null,
  };
  return {
    ok: true,
    data: {
      ...parts,
      year: YEAR,
      days,
      stats: summarize(days),
      milestones: findMilestones({ ...parts, login, year: YEAR, days }),
    },
  };
});
