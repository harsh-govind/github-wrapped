import "server-only";

import { BACKGROUND_SEARCH_SHARE, SEARCHES_PER_MINUTE } from "@/constants";
import { blockSearches, takeSearch } from "@/lib/github/search-budget";
import { logEvent } from "@/lib/logging/discord";
import type { GitHubReason, RawPull, Search } from "@/types";

export class GitHubError extends Error {
  readonly reason: GitHubReason;
  readonly retryAt: number;
  constructor(reason: GitHubReason, retryAt = 0) {
    super(`GitHub request ${reason}`);
    this.reason = reason;
    this.retryAt = retryAt;
  }
}

const { GITHUB_TOKEN, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = process.env;

const serverAuth = GITHUB_TOKEN
  ? `Bearer ${GITHUB_TOKEN}`
  : GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET
    ? `Basic ${Buffer.from(`${GITHUB_CLIENT_ID}:${GITHUB_CLIENT_SECRET}`).toString("base64")}`
    : undefined;

export const authenticated = Boolean(serverAuth);

export async function api<T>(
  path: string,
  auth: string | undefined = serverAuth,
): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "github-wrapped",
      ...(auth ? { Authorization: auth } : {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (response.ok) return response.json();
  if (response.status === 401 && auth) {
    console.error(
      "GitHub rejected the configured credentials; continuing without them.",
    );
    return api(path, "");
  }
  if (response.status === 404) throw new GitHubError("missing");
  if (response.status === 403 || response.status === 429) {
    void logEvent({
      kind: "rate_limited",
      detail: path.split("?")[0],
      fields: {
        Reason:
          response.headers.get("x-ratelimit-remaining") === "0"
            ? "Quota used up"
            : "Too many requests at once",
      },
    });
    const wait = Number(response.headers.get("retry-after")) * 1000;
    const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
    throw new GitHubError(
      "limited",
      wait ? Date.now() + wait : reset || Date.now() + 60_000,
    );
  }
  throw new GitHubError("failed");
}

export async function search<T>(
  kind: "issues" | "commits",
  query: string,
  options = "",
  auth: string | undefined = serverAuth,
  isBackground = false,
): Promise<Search<T>> {
  const key = auth ?? "";
  const quota = SEARCHES_PER_MINUTE[auth ? "signed" : "unsigned"];
  const retryAt = await takeSearch(
    key,
    isBackground ? Math.floor(quota * BACKGROUND_SEARCH_SHARE) : quota,
    isBackground,
  );
  if (retryAt !== null) throw new GitHubError("limited", retryAt);
  try {
    return await api<Search<T>>(
      `/search/${kind}?q=${encodeURIComponent(`${query} is:public`)}${options}`,
      auth,
    );
  } catch (error) {
    if (error instanceof GitHubError && error.reason === "limited") {
      blockSearches(key, error.retryAt);
    }
    throw error;
  }
}

export const pullRepo = (pull: RawPull) =>
  pull.repository_url.split("/repos/")[1];

export function outsideRepos(
  login: string,
  repos: string[],
  limit: number,
): string[] {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    if (!repo.toLowerCase().startsWith(`${login.toLowerCase()}/`)) {
      counts.set(repo, (counts.get(repo) ?? 0) + 1);
    }
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([repo]) => repo);
}

export const commitScope = (login: string, orgs: string[], repos: string[]) =>
  [
    `user:${login}`,
    ...orgs.map((org) => `org:${org}`),
    ...repos.map((repo) => `repo:${repo}`),
  ].join(" ");

export const getOrgs = async (login: string, auth?: string) =>
  (
    await api<{ login: string }[]>(`/users/${login}/orgs?per_page=10`, auth)
  ).map((org) => org.login);

export const hasGraph = Boolean(GITHUB_TOKEN);

export async function graph<T>(
  query: string,
  variables: Record<string, string>,
): Promise<T> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "github-wrapped",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 403 || response.status === 429)
    throw new GitHubError("limited", Date.now() + 60_000);
  if (!response.ok) throw new GitHubError("failed");
  const { data, errors } = (await response.json()) as {
    data?: T;
    errors?: { type?: string; message: string }[];
  };
  if (errors?.some((error) => error.type === "RATE_LIMITED"))
    throw new GitHubError("limited", Date.now() + 60_000);
  if (!data || errors?.length) {
    console.error("GitHub GraphQL:", errors?.[0]?.message);
    throw new GitHubError("failed");
  }
  return data;
}
