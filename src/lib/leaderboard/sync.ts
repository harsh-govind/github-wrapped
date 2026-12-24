import "server-only";

import {
  COMMITS_PER_PAGE,
  FIRST_DAY,
  LAST_DAY,
  LOOKED_UP_FRESH_FOR,
  MAX_COMMIT_PAGES,
  MINUTE_MS,
  SYNC_BUDGET,
  SYNC_CLAIM_FOR,
  SYNC_SCOPE_FOR,
  YEAR,
  YEARS,
} from "@/constants";
import { prisma } from "@/lib/db/prisma";
import { fetchCalendar } from "@/lib/github/calendar";
import {
  authenticated,
  commitScope,
  getOrgs,
  GitHubError,
  outsideRepos,
  pullRepo,
  search,
} from "@/lib/github/client";
import { logEvent } from "@/lib/logging/discord";
import { addDays, dayOf } from "@/lib/utils/dates";
import { yearSpan } from "@/lib/utils/edition";
import type {
  DayCounts,
  Person,
  RawCommit,
  RawPull,
  SyncDeveloper,
} from "@/types";

const FRESH_FOR = authenticated ? 3 * MINUTE_MS : 10 * MINUTE_MS;
const CLOSED = Date.parse(`${addDays(LAST_DAY, 3)}T00:00:00Z`);
const PAST_YEARS = YEARS.filter((year) => year !== YEAR);

let limitedUntil = 0;
let running: Promise<void> | null = null;
let pastLimitedUntil = 0;
let pastRunning: Promise<void> | null = null;

const ago = (ms: number) => new Date(Date.now() - ms);

const isFresh = (readAt: Date | null) =>
  readAt !== null &&
  (Date.now() - readAt.getTime() < FRESH_FOR || readAt.getTime() >= CLOSED);

export const covers = (commitsFrom: string | null, day: string) =>
  commitsFrom !== null &&
  (commitsFrom === "" || addDays(commitsFrom, 2) <= day);

export async function isLoading(id: number): Promise<boolean> {
  const developer = await prisma.developer.findUnique({
    where: { id },
    select: { calendarReadAt: true },
  });
  return !developer?.calendarReadAt;
}

function saveYear(developerId: number, year: number, days: DayCounts) {
  const { from, to } = yearSpan(year);
  return [
    prisma.contribution.deleteMany({
      where: { developerId, day: { gte: from, lte: to } },
    }),
    prisma.contribution.createMany({
      data: days
        .filter(({ count }) => count > 0)
        .map(({ date, count }) => ({ developerId, day: date, count })),
    }),
    year === YEAR
      ? prisma.developer.update({
          where: { id: developerId },
          data: { calendarReadAt: new Date() },
        })
      : prisma.pastYear.upsert({
          where: { developerId_year: { developerId, year } },
          create: { developerId, year },
          update: {},
        }),
  ];
}

async function syncCalendar(id: number, login: string): Promise<void> {
  const days = await fetchCalendar(login, YEAR);
  await prisma.$transaction(saveYear(id, YEAR, days));
}

export async function isHidden(id: number): Promise<boolean> {
  return (await prisma.hiddenDeveloper.count({ where: { id } })) > 0;
}

export async function recordDeveloper(
  { id, login, name }: Person,
  days: DayCounts,
): Promise<boolean> {
  const [hidden, known] = await Promise.all([
    prisma.hiddenDeveloper.findUnique({ where: { id } }),
    prisma.developer.findUnique({
      where: { id },
      select: { calendarReadAt: true },
    }),
  ]);
  if (hidden) return false;
  const loginKey = login.toLowerCase();
  const isRecent =
    known?.calendarReadAt && known.calendarReadAt > ago(60 * MINUTE_MS);
  await prisma.$transaction([
    prisma.developer.upsert({
      where: { id },
      create: { id, login, loginKey, name },
      update: { login, loginKey, name },
    }),
    ...(isRecent ? [] : saveYear(id, YEAR, days)),
  ]);
  if (known) return false;
  await logEvent({
    kind: "developer_added",
    login,
    fields: {
      Contributions: days.reduce((sum, { count }) => sum + count, 0),
      "Active days": days.filter(({ count }) => count > 0).length,
      "On the leaderboard": await prisma.developer.count(),
    },
  });
  return true;
}

export function syncPast(first: number = PAST_YEARS[0]): Promise<void> {
  pastRunning ??= readPastYears(first).finally(() => {
    pastRunning = null;
  });
  return pastRunning;
}

async function readPastYears(first: number) {
  const deadline = Date.now() + SYNC_BUDGET;
  const years = [first, ...PAST_YEARS.filter((year) => year !== first)];
  for (const year of years) {
    const missing = await prisma.developer.findMany({
      where: { pastYears: { none: { year } } },
      select: { id: true, login: true },
      orderBy: { id: "asc" },
    });
    for (let i = 0; i < missing.length; i += 4) {
      if (Date.now() > deadline || Date.now() < pastLimitedUntil) return;
      await Promise.all(
        missing
          .slice(i, i + 4)
          .map(({ id, login }) => readPastYear(id, login, year)),
      );
    }
  }
}

async function readPastYear(id: number, login: string, year: number) {
  try {
    const days = await fetchCalendar(login, year);
    await prisma.$transaction(saveYear(id, year, days));
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      const still = await prisma.developer.count({ where: { id } });
      if (still) throw error;
    } else if (error.reason === "limited") {
      pastLimitedUntil = Date.now() + MINUTE_MS;
    } else if (error.reason === "missing") {
      await prisma.$transaction(saveYear(id, year, []));
    } else {
      console.error(`Couldn't read ${login}'s ${year}: ${error.reason}`);
    }
  }
}

export async function missingFrom(year: number): Promise<number> {
  if (year === YEAR) return 0;
  return prisma.developer.count({ where: { pastYears: { none: { year } } } });
}

async function syncCalendars(deadline: number): Promise<void> {
  const due = await prisma.developer.findMany({
    where: {
      OR: [
        { calendarReadAt: null },
        { joinedAt: { not: null }, calendarReadAt: { lt: ago(FRESH_FOR) } },
        { calendarReadAt: { lt: ago(LOOKED_UP_FRESH_FOR) } },
      ],
    },
    select: { id: true, login: true, calendarReadAt: true },
    orderBy: { calendarReadAt: { sort: "asc", nulls: "first" } },
  });
  for (const { id, login, calendarReadAt } of due) {
    if (Date.now() > deadline) return;
    if (isFresh(calendarReadAt)) continue;
    try {
      await syncCalendar(id, login);
    } catch (error) {
      if (!(error instanceof GitHubError)) throw error;
      if (error.reason === "limited") return;
      console.error(`Couldn't read ${login}'s calendar: ${error.reason}`);
      await prisma.developer.updateMany({
        where: { id },
        data: { calendarReadAt: new Date() },
      });
    }
  }
}

async function findScope(
  developer: SyncDeveloper,
  auth?: string,
): Promise<string> {
  const { commitScope: known, commitScopeAt } = developer;
  if (known && commitScopeAt && commitScopeAt > ago(SYNC_SCOPE_FOR)) {
    return known;
  }
  const [orgs, pulls] = await Promise.all([
    getOrgs(developer.login, auth),
    search<RawPull>(
      "issues",
      `author:${developer.login} type:pr`,
      `&sort=created&order=desc&per_page=${COMMITS_PER_PAGE}`,
      auth,
    ),
  ]);
  return commitScope(
    developer.login,
    orgs,
    outsideRepos(developer.login, pulls.items.map(pullRepo), 8),
  );
}

const saveCommits = (developerId: number, items: RawCommit[]) => {
  const unique = new Map(items.map((item) => [item.sha, item]));
  return [
    prisma.commit.deleteMany({
      where: { developerId, sha: { in: [...unique.keys()] } },
    }),
    prisma.commit.createMany({
      data: [...unique.values()].map(
        ({ sha, html_url, commit, repository }) => ({
          developerId,
          sha,
          day: commit.author.date.slice(0, 10),
          authoredAt: commit.author.date,
          repo: repository.full_name,
          message: commit.message.split("\n")[0].slice(0, 300),
          url: html_url,
        }),
      ),
    }),
  ];
};

const SYNC_SELECT = {
  id: true,
  login: true,
  commitScope: true,
  commitScopeAt: true,
  commitsReadAt: true,
  commitsFrom: true,
} as const;

async function syncCommits(
  developer: SyncDeveloper,
  from: string,
  auth?: string,
  deadline = Infinity,
): Promise<void> {
  const { id, login } = developer;
  const now = new Date();
  const claim = await prisma.developer.updateMany({
    where: {
      id,
      OR: [{ claimedAt: null }, { claimedAt: { lt: ago(SYNC_CLAIM_FOR) } }],
    },
    data: { claimedAt: now },
  });
  if (claim.count === 0) return;

  try {
    const scope = await findScope(developer, auth);
    if (
      scope !== developer.commitScope ||
      !developer.commitScopeAt ||
      developer.commitScopeAt <= ago(SYNC_SCOPE_FOR)
    ) {
      await prisma.developer.updateMany({
        where: { id },
        data: { commitScope: scope, commitScopeAt: now },
      });
    }
    const find = (range: string, order: "asc" | "desc", page: number) =>
      search<RawCommit>(
        "commits",
        `author:${login} ${scope} author-date:${range}`,
        `&sort=author-date&order=${order}&per_page=${COMMITS_PER_PAGE}&page=${page}`,
        auth,
      );

    if (developer.commitsReadAt && !isFresh(developer.commitsReadAt)) {
      const since = addDays(dayOf(developer.commitsReadAt.getTime()), -2);
      const items: RawCommit[] = [];
      let complete = false;
      for (let page = 1; page <= MAX_COMMIT_PAGES && !complete; page++) {
        const result = await find(`>=${since}`, "asc", page);
        items.push(...result.items);
        complete = result.items.length < COMMITS_PER_PAGE;
      }
      const upTo = complete
        ? now
        : new Date(items[items.length - 1].commit.author.date);
      await prisma.$transaction([
        prisma.commit.deleteMany({
          where: { developerId: id, day: { gt: since } },
        }),
        ...saveCommits(id, items),
        prisma.developer.update({
          where: { id },
          data: { commitsReadAt: upTo },
        }),
      ]);
    }

    let cursor = developer.commitsFrom ?? addDays(dayOf(now.getTime()), 2);
    let page = 1;
    while (!covers(cursor, from) && Date.now() < deadline) {
      const { items } = await find(`<=${addDays(cursor, 1)}`, "desc", page);
      let next = cursor;
      if (items.length < COMMITS_PER_PAGE) {
        next = "";
      } else {
        const oldest = dayOf(
          Date.parse(items[items.length - 1].commit.author.date),
        );
        if (oldest < cursor) next = oldest;
        else if (page === MAX_COMMIT_PAGES) next = addDays(cursor, -1);
      }
      page = next === cursor ? page + 1 : 1;
      cursor = next;
      await prisma.$transaction([
        ...saveCommits(id, items),
        prisma.developer.update({
          where: { id },
          data: {
            commitsFrom: cursor,
            commitsReadAt: developer.commitsReadAt ? undefined : now,
          },
        }),
      ]);
    }
  } finally {
    await prisma.developer.updateMany({
      where: { id },
      data: { claimedAt: null },
    });
  }
}

export function syncAll(from: string): Promise<void> {
  running ??= readEveryone(from).finally(() => {
    running = null;
  });
  return running;
}

async function readEveryone(from: string) {
  const deadline = Date.now() + SYNC_BUDGET;
  await syncCalendars(deadline);
  for (const target of new Set([from, FIRST_DAY])) {
    const joined = await prisma.developer.findMany({
      where: { joinedAt: { not: null } },
      select: SYNC_SELECT,
      orderBy: { commitsReadAt: { sort: "asc", nulls: "first" } },
    });
    for (const developer of joined) {
      if (Date.now() < limitedUntil || Date.now() > deadline) return;
      if (
        isFresh(developer.commitsReadAt) &&
        covers(developer.commitsFrom, target)
      ) {
        continue;
      }
      try {
        await syncCommits(developer, target, undefined, deadline);
      } catch (error) {
        if (!(error instanceof GitHubError)) throw error;
        if (error.reason === "limited") limitedUntil = error.retryAt;
        else console.error(`Couldn't sync ${developer.login}: ${error.reason}`);
      }
    }
  }
}

export async function syncNewcomer(id: number, from: string, auth: string) {
  const developer = await prisma.developer.findUnique({
    where: { id },
    select: SYNC_SELECT,
  });
  if (!developer) return;
  try {
    await syncCalendar(developer.id, developer.login);
    await syncCommits(developer, from, auth);
    await syncPast();
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
  }
}
