/** The GitHub REST client. Free of framework imports so sync can be tested on its own. */

export type Reason = "missing" | "limited" | "failed";

export class GitHubError extends Error {
  readonly reason: Reason;
  /** When a rate limit lifts, in epoch milliseconds. */
  readonly retryAt: number;
  constructor(reason: Reason, retryAt = 0) {
    super(`GitHub request ${reason}`);
    this.reason = reason;
    this.retryAt = retryAt;
  }
}

const { GITHUB_TOKEN, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = process.env;

/** Either credential raises the limits. Neither is used to read anything private. */
const serverAuth = GITHUB_TOKEN
  ? `Bearer ${GITHUB_TOKEN}`
  : GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET
    ? `Basic ${Buffer.from(`${GITHUB_CLIENT_ID}:${GITHUB_CLIENT_SECRET}`).toString("base64")}`
    : undefined;

export const authenticated = Boolean(serverAuth);

export async function api<T>(path: string, auth: string | undefined = serverAuth): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "github-recap",
      ...(auth ? { Authorization: auth } : {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (response.ok) return response.json();
  // Expired or mistyped credentials shouldn't take the site down; public data needs none.
  if (response.status === 401 && auth) {
    console.error("GitHub rejected the configured credentials; continuing without them.");
    return api(path, "");
  }
  if (response.status === 404) throw new GitHubError("missing");
  if (response.status === 403 || response.status === 429) {
    const wait = Number(response.headers.get("retry-after")) * 1000;
    const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
    throw new GitHubError("limited", wait ? Date.now() + wait : reset || Date.now() + 60_000);
  }
  throw new GitHubError("failed");
}

export type Search<T> = { total_count: number; items: T[] };

// `is:public` matters: search would otherwise include private work the credentials can see.
export const search = <T>(
  kind: "issues" | "commits",
  query: string,
  options = "",
  auth?: string,
) => api<Search<T>>(`/search/${kind}?q=${encodeURIComponent(`${query} is:public`)}${options}`, auth);

export type RawCommit = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { date: string } };
  repository: { full_name: string };
};

export type RawPull = {
  title: string;
  html_url: string;
  repository_url: string;
  created_at: string;
  pull_request: { merged_at: string | null };
};

export const pullRepo = (pull: RawPull) => pull.repository_url.split("/repos/")[1];

/** The most frequent repositories in `pulls` that belong to somebody else. */
export function outsideRepos(login: string, repos: string[], limit: number): string[] {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    if (!repo.toLowerCase().startsWith(`${login.toLowerCase()}/`)) {
      counts.set(repo, (counts.get(repo) ?? 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([repo]) => repo);
}

/**
 * Where to look for someone's commits: their own repositories, their public organizations
 * and projects they send pull requests to.
 *
 * Searching by author alone counts every mirror and re-upload of a repository, which
 * inflates well-known people by orders of magnitude, so commit search is always scoped.
 */
export const commitScope = (login: string, orgs: string[], repos: string[]) =>
  [`user:${login}`, ...orgs.map((org) => `org:${org}`), ...repos.map((repo) => `repo:${repo}`)].join(" ");

export const getOrgs = async (login: string, auth?: string) =>
  (await api<{ login: string }[]>(`/users/${login}/orgs?per_page=10`, auth)).map((org) => org.login);

/** GraphQL needs a token, but one request there replaces a dozen searches here. */
export const hasGraph = Boolean(GITHUB_TOKEN);

export async function graph<T>(query: string, variables: Record<string, string>): Promise<T> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, "Content-Type": "application/json", "User-Agent": "github-recap" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 403 || response.status === 429) throw new GitHubError("limited", Date.now() + 60_000);
  if (!response.ok) throw new GitHubError("failed");
  const { data, errors } = (await response.json()) as { data?: T; errors?: { type?: string; message: string }[] };
  if (errors?.some((error) => error.type === "RATE_LIMITED")) throw new GitHubError("limited", Date.now() + 60_000);
  if (!data || errors?.length) {
    console.error("GitHub GraphQL:", errors?.[0]?.message);
    throw new GitHubError("failed");
  }
  return data;
}
