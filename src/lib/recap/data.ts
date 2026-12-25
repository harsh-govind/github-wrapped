import { after, connection } from "next/server";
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
import type { Profile, RecapParts, SavedRecap, YearResult } from "@/types";
import {
  RECAP_FRESH_FOR,
  RECAP_RETRY_AFTER,
  RECAP_USABLE_FOR,
  YEAR,
} from "@/constants";
import { readRecap, rememberRecap } from "@/lib/recap/store";

function toResult(
  parts: RecapParts,
  isSaved: boolean,
  loadedAt: Date,
): YearResult {
  const { profile, days } = parts;
  const login = profile.login.toLowerCase();
  return {
    ok: true,
    isSaved,
    loadedAt,
    data: {
      ...parts,
      year: YEAR,
      stats: summarize(days),
      milestones: findMilestones({ ...parts, login, year: YEAR, days }),
    },
  };
}

async function fetchYear(
  username: string,
  savedRecap: SavedRecap | null,
): Promise<YearResult> {
  const saved = savedRecap?.parts ?? null;
  const login = username.toLowerCase();
  const details = Promise.all([getRepos(login), getActivity(login, YEAR)]);
  const [profile, calendar] = await Promise.all([
    getProfile(login),
    getCalendar(login, YEAR),
  ]);
  if (profile.ok && profile.data.kind === "Organization") {
    return { ok: false, reason: "organization" };
  }
  if (!profile.ok && profile.reason === "missing") {
    return { ok: false, reason: "missing" };
  }
  if (!calendar.ok) {
    return savedRecap
      ? toResult(savedRecap.parts, true, savedRecap.savedAt)
      : calendar;
  }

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
  const unknown: Profile = {
    id: null,
    login: username,
    name: username,
    avatar: `https://github.com/${login}.png`,
    kind: "User",
    createdAt: null,
  };
  return toResult(
    {
      profile: profile.ok ? profile.data : (saved?.profile ?? unknown),
      days: calendar.data,
      pulls: pulls ?? saved?.pulls ?? null,
      repos: repos.ok ? repos.data : (saved?.repos ?? null),
      commits: commits.ok ? commits.data : (saved?.commits ?? null),
    },
    false,
    new Date(),
  );
}

export const loadYear = cache(async (username: string): Promise<YearResult> => {
  await connection();
  if (!isUsername(username)) return { ok: false, reason: "missing" };

  const saved = await readRecap(username);
  if (!saved) return fetchYear(username, null);
  const age = Date.now() - saved.savedAt.getTime();
  const { repos, pulls, commits } = saved.parts;
  const isPartial = !repos || !pulls || !commits;
  if (age > (isPartial ? RECAP_RETRY_AFTER : RECAP_USABLE_FOR)) {
    return fetchYear(username, saved);
  }
  if (age > RECAP_FRESH_FOR) {
    after(async () => {
      const fresh = await fetchYear(username, saved);
      if (fresh.ok && !fresh.isSaved) await rememberRecap(fresh.data);
    });
  }
  return toResult(saved.parts, true, saved.savedAt);
});

export async function refreshYear(username: string): Promise<YearResult> {
  const saved = await readRecap(username);
  const fresh = await fetchYear(username, saved);
  if (fresh.ok && !fresh.isSaved) await rememberRecap(fresh.data, true);
  return fresh;
}
