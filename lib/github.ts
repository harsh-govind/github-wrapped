import { cacheLife } from "next/cache";

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "missing" | "limited" | "failed" };

export type Day = { date: string; count: number; level: number };

export type Profile = {
  login: string;
  name: string;
  avatar: string;
  kind: "User" | "Organization" | "Bot";
  createdAt: string | null;
};

export type Repo = {
  fullName: string;
  url: string;
  description: string | null;
  createdAt: string;
  stars: number;
  fork: boolean;
  language: string | null;
};

export type Pull = {
  title: string;
  url: string;
  repo: string;
  createdAt: string;
  mergedAt: string | null;
};

export type Pulls = { total: number; merged: number; issues: number; earliest: Pull[] };

export type Commits = {
  total: number;
  sampled: number;
  /** Estimated from the sample when there are more commits than we fetched. */
  byRepo: { repo: string; commits: number }[];
  byHour: number[];
  first: { message: string; url: string; repo: string; date: string } | null;
};

const token = process.env.GITHUB_TOKEN;

const HEADERS: HeadersInit = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "github-recap",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

class GitHubError extends Error {
  constructor(readonly reason: "missing" | "limited" | "failed") {
    super(`GitHub request ${reason}`);
  }
}

async function api<T>(path: string): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: HEADERS,
    signal: AbortSignal.timeout(15_000),
  });
  if (response.ok) return response.json();
  if (response.status === 404) throw new GitHubError("missing");
  if (response.status === 403 || response.status === 429) throw new GitHubError("limited");
  throw new GitHubError("failed");
}

/** Successes are cached for hours. Failures are kept briefly so a retry can recover. */
async function settle<T>(load: () => Promise<T>): Promise<Result<T>> {
  try {
    const data = await load();
    cacheLife("hours");
    return { ok: true, data };
  } catch (error) {
    const reason = error instanceof GitHubError ? error.reason : "failed";
    if (reason === "failed") console.error(error);
    cacheLife({ stale: 0, revalidate: 20, expire: 60 });
    return { ok: false, reason };
  }
}

export async function getProfile(login: string): Promise<Result<Profile>> {
  "use cache";
  return settle(async () => {
    const user = await api<{
      login: string;
      name: string | null;
      avatar_url: string;
      type: Profile["kind"];
      created_at: string;
    }>(`/users/${login}`);
    return {
      login: user.login,
      name: user.name?.trim() || user.login,
      avatar: user.avatar_url,
      kind: user.type,
      createdAt: user.created_at.slice(0, 10),
    };
  });
}

/**
 * The public contribution calendar, the same one shown on a profile page. There is no
 * REST endpoint for it and GraphQL requires a token, so this reads the HTML fragment.
 */
export async function getCalendar(login: string, year: number): Promise<Result<Day[]>> {
  "use cache";
  return settle(async () => {
    const response = await fetch(
      `https://github.com/users/${login}/contributions?from=${year}-01-01&to=${year}-12-31`,
      { headers: { "User-Agent": "github-recap" }, signal: AbortSignal.timeout(15_000) },
    );
    if (response.status === 404) throw new GitHubError("missing");
    if (response.status === 429) throw new GitHubError("limited");
    if (!response.ok) throw new GitHubError("failed");
    const html = await response.text();

    const counts = new Map<string, number>();
    for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)/g)) {
      counts.set(id, parseInt(text.replaceAll(",", ""), 10) || 0);
    }

    const today = new Date().toISOString().slice(0, 10);
    const days: Day[] = [];
    for (const [cell] of html.matchAll(/<td[^>]*\bdata-date="[^>]*>/g)) {
      const attribute = (name: string) => cell.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
      const date = attribute("data-date");
      if (!date.startsWith(`${year}-`) || date > today) continue;
      days.push({
        date,
        count: counts.get(attribute("id")) ?? 0,
        level: Number(attribute("data-level")) || 0,
      });
    }
    // An empty or tooltip-less page means GitHub changed its markup, not a quiet year.
    if (days.length === 0 || counts.size === 0) throw new GitHubError("failed");
    return days.sort((a, b) => a.date.localeCompare(b.date));
  });
}

export async function getRepos(login: string): Promise<Result<Repo[]>> {
  "use cache";
  return settle(async () => {
    type Raw = {
      full_name: string;
      html_url: string;
      description: string | null;
      created_at: string;
      stargazers_count: number;
      fork: boolean;
      language: string | null;
    };
    const repos: Raw[] = [];
    for (let page = 1; page <= 5; page++) {
      const batch = await api<Raw[]>(
        `/users/${login}/repos?type=owner&sort=created&per_page=100&page=${page}`,
      );
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    return repos.map((repo) => ({
      fullName: repo.full_name,
      url: repo.html_url,
      description: repo.description,
      createdAt: repo.created_at.slice(0, 10),
      stars: repo.stargazers_count,
      fork: repo.fork,
      language: repo.language,
    }));
  });
}

type Search<T> = { total_count: number; items: T[] };

// `is:public` matters: with a personal token, search would otherwise return the token
// owner's private work and show it to everyone.
const search = <T>(kind: "issues" | "commits", query: string, options = "") =>
  api<Search<T>>(`/search/${kind}?q=${encodeURIComponent(`${query} is:public`)}${options}`);

export async function getPulls(login: string, year: number): Promise<Result<Pulls>> {
  "use cache";
  return settle(async () => {
    type Raw = {
      title: string;
      html_url: string;
      repository_url: string;
      created_at: string;
      pull_request: { merged_at: string | null };
    };
    const created = `author:${login} created:${year}-01-01..${year}-12-31`;
    const [opened, merged, issues] = await Promise.all([
      search<Raw>("issues", `${created} type:pr`, "&sort=created&order=asc&per_page=100"),
      search("issues", `${created} type:pr is:merged`, "&per_page=1"),
      search("issues", `${created} type:issue`, "&per_page=1"),
    ]);
    return {
      total: opened.total_count,
      merged: merged.total_count,
      issues: issues.total_count,
      earliest: opened.items.map((pull) => ({
        title: pull.title,
        url: pull.html_url,
        repo: pull.repository_url.split("/repos/")[1],
        createdAt: pull.created_at.slice(0, 10),
        mergedAt: pull.pull_request.merged_at?.slice(0, 10) ?? null,
      })),
    };
  });
}

/**
 * Commits to the person's own repositories plus `otherRepos`.
 *
 * Searching by author alone counts every mirror and re-upload of a repository, which
 * inflates well-known people by orders of magnitude, so the search is always scoped.
 */
export async function getCommits(
  login: string,
  year: number,
  otherRepos: string[],
): Promise<Result<Commits>> {
  "use cache";
  return settle(async () => {
    type Raw = {
      sha: string;
      html_url: string;
      commit: { message: string; author: { date: string } };
      repository: { full_name: string };
    };
    const scope = [`user:${login}`, ...otherRepos.map((repo) => `repo:${repo}`)].join(" ");

    // Search returns 100 at a time, so sample evenly across the year. Without a token
    // there are only 10 searches a minute: quarters instead of months.
    const months = token ? 1 : 3;
    const today = new Date().toISOString().slice(0, 10);
    const windows: string[] = [];
    for (let month = 1; month <= 12; month += months) {
      const from = `${year}-${String(month).padStart(2, "0")}-01`;
      if (from > today) break;
      const end = new Date(Date.UTC(year, month - 1 + months, 0)).toISOString().slice(0, 10);
      windows.push(`${from}..${end}`);
    }
    const pages = await Promise.all(
      windows.map((range) =>
        search<Raw>(
          "commits",
          `author:${login} ${scope} author-date:${range}`,
          "&sort=author-date&order=asc&per_page=100",
        ),
      ),
    );

    const repos = new Map<string, number>();
    const byHour = new Array<number>(24).fill(0);
    let sampled = 0;
    for (const { total_count, items } of pages) {
      const weight = items.length ? total_count / items.length : 0;
      sampled += items.length;
      for (const item of items) {
        const name = item.repository.full_name;
        repos.set(name, (repos.get(name) ?? 0) + weight);
        // Timestamps keep the UTC offset recorded in the commit, so this is usually local time.
        byHour[Number(item.commit.author.date.slice(11, 13))] += weight;
      }
    }
    const first = pages.find((page) => page.items.length)?.items[0];
    return {
      total: pages.reduce((sum, page) => sum + page.total_count, 0),
      sampled,
      byRepo: [...repos]
        .map(([repo, commits]) => ({ repo, commits: Math.round(commits) }))
        .sort((a, b) => b.commits - a.commits),
      byHour: byHour.map(Math.round),
      first: first
        ? {
            message: first.commit.message.split("\n")[0],
            url: first.html_url,
            repo: first.repository.full_name,
            date: first.commit.author.date.slice(0, 10),
          }
        : null,
    };
  });
}

