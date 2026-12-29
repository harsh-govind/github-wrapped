export type Day = { date: string; count: number; level: number };

export type GitHubReason = "missing" | "limited" | "failed";

export type Search<T> = { total_count: number; items: T[] };

export type SearchBudget = { sent: number[]; blockedUntil: number };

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

export type Result<T> =
  { ok: true; data: T } | { ok: false; reason: GitHubReason };

export type Profile = {
  id: number | null;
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

export type Pulls = {
  total: number;
  merged: number;
  issues: number;
  earliest: Pull[];
};

export type RepoCount = { repo: string; commits: number };

export type Commits = {
  total: number;
  byRepo: RepoCount[];
  exact: boolean;
  byHour: number[] | null;
  sampled: number;
  first: { message: string; url: string; repo: string; date: string } | null;
};

export type Activity = { pulls: Pulls; byRepo: RepoCount[] | null };

export type ActivityData = {
  user: {
    contributionsCollection: {
      commitContributionsByRepository: {
        repository: { nameWithOwner: string; isPrivate: boolean };
        contributions: { totalCount: number };
      }[];
    };
  } | null;
  opened: {
    issueCount: number;
    nodes: {
      title: string;
      url: string;
      createdAt: string;
      mergedAt: string | null;
      repository: { nameWithOwner: string };
    }[];
  };
  merged: { issueCount: number };
  issues: { issueCount: number };
};
