export const ACTIVITY_QUERY = `query($login: String!, $from: DateTime!, $to: DateTime!, $opened: String!, $merged: String!, $issues: String!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      commitContributionsByRepository(maxRepositories: 100) {
        repository { nameWithOwner isPrivate }
        contributions { totalCount }
      }
    }
  }
  opened: search(type: ISSUE, first: 100, query: $opened) {
    issueCount
    nodes { ... on PullRequest { title url createdAt mergedAt repository { nameWithOwner } } }
  }
  merged: search(type: ISSUE, first: 1, query: $merged) { issueCount }
  issues: search(type: ISSUE, first: 1, query: $issues) { issueCount }
}`;

export const SEARCHES_PER_MINUTE = { signed: 30, unsigned: 10 };

export const BACKGROUND_SEARCH_SHARE = 2 / 3;

export const SEARCH_MAX_WAIT = 5_000;

export const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export const GITHUB_PAGES = new Set([
  "about",
  "apps",
  "collections",
  "customer-stories",
  "enterprise",
  "explore",
  "features",
  "issues",
  "login",
  "marketplace",
  "new",
  "notifications",
  "orgs",
  "pricing",
  "pulls",
  "search",
  "security",
  "settings",
  "signup",
  "sponsors",
  "topics",
  "trending",
]);

export const githubTag = (login: string) => `github:${login.toLowerCase()}`;
