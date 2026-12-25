import { cacheLife, cacheTag } from "next/cache";

import { githubTag } from "@/constants";
import {
  api,
  commitScope,
  getOrgs,
  GitHubError,
  graph,
  hasGraph,
  pullRepo,
  search,
} from "@/lib/github/client";
import { fetchCalendar } from "@/lib/github/calendar";
import type {
  Activity,
  ActivityData,
  Commits,
  Day,
  Profile,
  RawCommit,
  RawPull,
  Repo,
  RepoCount,
  Result,
  Search,
} from "@/types";
import { ACTIVITY_QUERY } from "@/constants";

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
  cacheTag(githubTag(login));
  return settle(async () => {
    const user = await api<{
      id: number;
      login: string;
      name: string | null;
      avatar_url: string;
      type: Profile["kind"];
      created_at: string;
    }>(`/users/${login}`);
    return {
      id: user.id,
      login: user.login,
      name: user.name?.trim() || user.login,
      avatar: user.avatar_url,
      kind: user.type,
      createdAt: user.created_at.slice(0, 10),
    };
  });
}

export async function getCalendar(
  login: string,
  year: number,
): Promise<Result<Day[]>> {
  "use cache";
  cacheTag(githubTag(login));
  return settle(() => fetchCalendar(login, year));
}

export async function getRepos(login: string): Promise<Result<Repo[]>> {
  "use cache";
  cacheTag(githubTag(login));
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

export async function getActivity(
  login: string,
  year: number,
): Promise<Result<Activity>> {
  "use cache";
  cacheTag(githubTag(login));
  return settle(async () => {
    const created = `author:${login} created:${year}-01-01..${year}-12-31`;
    if (hasGraph) {
      const data = await graph<ActivityData>(ACTIVITY_QUERY, {
        login,
        from: `${year}-01-01T00:00:00Z`,
        to: `${year}-12-31T23:59:59Z`,
        opened: `${created} type:pr is:public sort:created-asc`,
        merged: `${created} type:pr is:merged is:public`,
        issues: `${created} type:issue is:public`,
      });
      return {
        pulls: {
          total: data.opened.issueCount,
          merged: data.merged.issueCount,
          issues: data.issues.issueCount,
          earliest: data.opened.nodes.map((pull) => ({
            title: pull.title,
            url: pull.url,
            repo: pull.repository.nameWithOwner,
            createdAt: pull.createdAt.slice(0, 10),
            mergedAt: pull.mergedAt?.slice(0, 10) ?? null,
          })),
        },
        byRepo: (
          data.user?.contributionsCollection.commitContributionsByRepository ??
          []
        )
          .filter(({ repository }) => !repository.isPrivate)
          .map(({ repository, contributions }) => ({
            repo: repository.nameWithOwner,
            commits: contributions.totalCount,
          })),
      };
    }

    const [opened, merged, issues] = await Promise.all([
      search<RawPull>(
        "issues",
        `${created} type:pr`,
        "&sort=created&order=asc&per_page=100",
      ),
      search("issues", `${created} type:pr is:merged`, "&per_page=1"),
      search("issues", `${created} type:issue`, "&per_page=1"),
    ]);
    return {
      pulls: {
        total: opened.total_count,
        merged: merged.total_count,
        issues: issues.total_count,
        earliest: opened.items.map((pull) => ({
          title: pull.title,
          url: pull.html_url,
          repo: pullRepo(pull),
          createdAt: pull.created_at.slice(0, 10),
          mergedAt: pull.pull_request.merged_at?.slice(0, 10) ?? null,
        })),
      },
      byRepo: null,
    };
  });
}

export async function getCommits(
  login: string,
  year: number,
  otherRepos: string[],
  known: RepoCount[] | null,
): Promise<Result<Commits>> {
  "use cache";
  cacheTag(githubTag(login));
  return settle(async () => {
    const counted =
      known && known.reduce((sum, { commits }) => sum + commits, 0);
    let found: Search<RawCommit>[] = [];
    try {
      const scope = commitScope(login, await getOrgs(login), otherRepos);
      const find = (range: string, order: "asc" | "desc") =>
        search<RawCommit>(
          "commits",
          `author:${login} ${scope} author-date:${range}`,
          `&sort=author-date&order=${order}&per_page=100`,
        );
      const whole = `${year}-01-01..${year}-12-31`;
      if (known) {
        const first = await find(whole, "asc");
        found =
          first.total_count > 100
            ? [first, await find(whole, "desc")]
            : [first];
      } else {
        const today = new Date().toISOString().slice(0, 10);
        const quarters = [
          ["01-01", "03-31"],
          ["04-01", "06-30"],
          ["07-01", "09-30"],
          ["10-01", "12-31"],
        ];
        found = await Promise.all(
          quarters
            .filter(([from]) => `${year}-${from}` <= today)
            .map(([from, to]) => find(`${year}-${from}..${year}-${to}`, "asc")),
        );
      }
    } catch (error) {
      if (!known) throw error;
    }

    const repos = new Map<string, number>();
    const hours = new Array<number>(24).fill(0);
    const seen = new Set<string>();
    for (const { total_count, items } of found) {
      const weight = known ? 1 : items.length ? total_count / items.length : 0;
      for (const item of items) {
        if (seen.has(item.sha)) continue;
        seen.add(item.sha);
        const name = item.repository.full_name;
        repos.set(name, (repos.get(name) ?? 0) + weight);
        hours[Number(item.commit.author.date.slice(11, 13))] += weight;
      }
    }
    const total =
      counted ?? found.reduce((sum, page) => sum + page.total_count, 0);
    const first = found.find((page) => page.items.length)?.items[0];
    return {
      total,
      byRepo: (
        known ??
        [...repos].map(([repo, commits]) => ({
          repo,
          commits: Math.round(commits),
        }))
      ).toSorted((a, b) => b.commits - a.commits),
      exact: known !== null || seen.size >= total,
      byHour: seen.size ? hours.map(Math.round) : null,
      sampled: seen.size,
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
