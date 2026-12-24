import {
  commitScope,
  getOrgs,
  GitHubError,
  outsideRepos,
  pullRepo,
  search,
  authenticated,
} from "@/lib/github/client";
import { db } from "@/lib/db/client";
import { addDays, dayOf } from "@/lib/utils/dates";
import { fetchCalendar } from "@/lib/github/calendar";
import { yearSpan } from "@/lib/utils/edition";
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
import type {
  DayCounts,
  Person,
  RawCommit,
  RawPull,
  SyncMember,
} from "@/types";

const FRESH_FOR = authenticated ? 3 * MINUTE_MS : 10 * MINUTE_MS;

let limitedUntil = 0;

export const covers = (syncedFrom: string | null, day: string) =>
  syncedFrom !== null && (syncedFrom === "" || addDays(syncedFrom, 2) <= day);

const CLOSED = Date.parse(`${addDays(LAST_DAY, 3)}T00:00:00Z`);

const isFresh = (member: Pick<SyncMember, "syncedAt">, now: number) =>
  member.syncedAt !== null &&
  (now - member.syncedAt < FRESH_FOR || member.syncedAt >= CLOSED);

async function readMembers(): Promise<SyncMember[]> {
  const { rows } = await (
    await db()
  ).execute(
    "select id, login, scope, scope_at, synced_at, synced_from from members where joined_at > 0 order by synced_at is not null, synced_at",
  );
  return rows.map((row) => ({
    id: Number(row.id),
    login: String(row.login),
    scope: row.scope as string | null,
    scopeAt: Number(row.scope_at),
    syncedAt: row.synced_at === null ? null : Number(row.synced_at),
    syncedFrom: row.synced_from as string | null,
  }));
}

export async function isLoading(id: number): Promise<boolean> {
  const { rows } = await (
    await db()
  ).execute({ sql: "select 1 from calendars where member_id = ?", args: [id] });
  return rows.length === 0;
}

function saveYear(id: number, year: number, days: DayCounts) {
  const { from, to } = yearSpan(year);
  const active = days
    .filter(({ count }) => count > 0)
    .map(({ date, count }) => [date, count]);
  return [
    {
      sql: "delete from contributions where member_id = ? and day between ? and ?",
      args: [id, from, to],
    },
    {
      sql: "insert into contributions (member_id, day, count) select ?, value ->> 0, value ->> 1 from json_each(?)",
      args: [id, JSON.stringify(active)],
    },
    year === YEAR
      ? {
          sql: "insert or replace into calendars (member_id, read_at) values (?, ?)",
          args: [id, Date.now()],
        }
      : {
          sql: "insert or ignore into past_years (member_id, year) values (?, ?)",
          args: [id, year],
        },
  ];
}

async function syncCalendar(id: number, login: string): Promise<void> {
  await (
    await db()
  ).batch(saveYear(id, YEAR, await fetchCalendar(login, YEAR)), "write");
}

export async function recordPerson(
  { id, login, name }: Person,
  days: DayCounts,
): Promise<void> {
  const client = await db();
  const [hidden, recent] = await client.batch([
    { sql: "select 1 from hidden where id = ?", args: [id] },
    {
      sql: "select 1 from calendars where member_id = ? and read_at > ?",
      args: [id, Date.now() - 60 * MINUTE_MS],
    },
  ]);
  if (hidden.rows.length) return;
  await client.batch(
    [
      {
        sql: `insert into members (id, login, name, joined_at) values (?, ?, ?, 0)
            on conflict (id) do update set login = excluded.login, name = excluded.name`,
        args: [id, login, name],
      },
      ...(recent.rows.length ? [] : saveYear(id, YEAR, days)),
    ],
    "write",
  );
}

const PAST = YEARS.filter((year) => year !== YEAR);
let pastRunning: Promise<void> | null = null;
let pastLimitedUntil = 0;

export function syncPast(first: number = PAST[0]): Promise<void> {
  pastRunning ??= (async () => {
    const deadline = Date.now() + SYNC_BUDGET;
    const client = await db();
    const { rows } = await client.execute({
      sql: `select m.id, m.login, y.value as year from members m join json_each(?1) y
            where not exists (select 1 from past_years p where p.member_id = m.id and p.year = y.value)
            order by y.value != ?2, y.value desc, m.id`,
      args: [JSON.stringify(PAST), first],
    });
    for (let i = 0; i < rows.length; i += 4) {
      if (Date.now() > deadline || Date.now() < pastLimitedUntil) return;
      await Promise.all(
        rows.slice(i, i + 4).map(async (row) => {
          const [id, year, login] = [
            Number(row.id),
            Number(row.year),
            String(row.login),
          ];
          try {
            await client.batch(
              saveYear(id, year, await fetchCalendar(login, year)),
              "write",
            );
          } catch (error) {
            if (!(error instanceof GitHubError)) {
              const { rows: still } = await client.execute({
                sql: "select 1 from members where id = ?",
                args: [id],
              });
              if (still.length) throw error;
            } else if (error.reason === "limited")
              pastLimitedUntil = Date.now() + MINUTE_MS;
            else if (error.reason === "missing")
              await client.batch(saveYear(id, year, []), "write");
            else
              console.error(
                `Couldn't read ${login}'s ${year}: ${error.reason}`,
              );
          }
        }),
      );
    }
  })().finally(() => {
    pastRunning = null;
  });
  return pastRunning;
}

export async function missingFrom(year: number): Promise<number> {
  if (year === YEAR) return 0;
  const { rows } = await (
    await db()
  ).execute({
    sql: "select count(*) as n from members m where not exists (select 1 from past_years p where p.member_id = m.id and p.year = ?)",
    args: [year],
  });
  return Number(rows[0].n);
}

async function syncCalendars(deadline: number): Promise<void> {
  const { rows } = await (
    await db()
  ).execute(
    "select m.id, m.login, m.joined_at, c.read_at from members m left join calendars c on c.member_id = m.id order by c.read_at is not null, c.read_at",
  );
  for (const row of rows) {
    if (Date.now() > deadline) return;
    const syncedAt = row.read_at === null ? null : Number(row.read_at);
    if (isFresh({ syncedAt }, Date.now())) continue;
    if (
      Number(row.joined_at) === 0 &&
      syncedAt !== null &&
      Date.now() - syncedAt < LOOKED_UP_FRESH_FOR
    )
      continue;
    try {
      await syncCalendar(Number(row.id), String(row.login));
    } catch (error) {
      if (!(error instanceof GitHubError)) throw error;
      if (error.reason === "limited") return;
      console.error(`Couldn't read ${row.login}'s calendar: ${error.reason}`);
    }
  }
}

async function findScope(member: SyncMember, auth?: string): Promise<string> {
  if (member.scope && Date.now() - member.scopeAt < SYNC_SCOPE_FOR)
    return member.scope;
  const [orgs, pulls] = await Promise.all([
    getOrgs(member.login, auth),
    search<RawPull>(
      "issues",
      `author:${member.login} type:pr`,
      `&sort=created&order=desc&per_page=${COMMITS_PER_PAGE}`,
      auth,
    ),
  ]);
  return commitScope(
    member.login,
    orgs,
    outsideRepos(member.login, pulls.items.map(pullRepo), 8),
  );
}

const insert = (id: number, items: RawCommit[]) =>
  items.map(({ sha, html_url, commit, repository }) => ({
    sql: "insert or replace into commits (member_id, sha, day, authored_at, repo, message, url) values (?, ?, ?, ?, ?, ?, ?)",
    args: [
      id,
      sha,
      commit.author.date.slice(0, 10),
      commit.author.date,
      repository.full_name,
      commit.message.split("\n")[0].slice(0, 300),
      html_url,
    ],
  }));

export async function syncMember(
  member: SyncMember,
  from: string,
  auth?: string,
  deadline = Infinity,
): Promise<void> {
  const client = await db();
  const now = Date.now();
  const claim = await client.execute({
    sql: "update members set claimed_at = ? where id = ? and claimed_at < ?",
    args: [now, member.id, now - SYNC_CLAIM_FOR],
  });
  if (claim.rowsAffected === 0) return;

  try {
    const scope = await findScope(member, auth);
    if (scope !== member.scope || now - member.scopeAt >= SYNC_SCOPE_FOR) {
      await client.execute({
        sql: "update members set scope = ?, scope_at = ? where id = ?",
        args: [scope, now, member.id],
      });
    }
    const find = (range: string, order: "asc" | "desc", page: number) =>
      search<RawCommit>(
        "commits",
        `author:${member.login} ${scope} author-date:${range}`,
        `&sort=author-date&order=${order}&per_page=${COMMITS_PER_PAGE}&page=${page}`,
        auth,
      );

    if (member.syncedAt !== null && !isFresh(member, now)) {
      const since = addDays(dayOf(member.syncedAt), -2);
      const items: RawCommit[] = [];
      let complete = false;
      for (let page = 1; page <= MAX_COMMIT_PAGES && !complete; page++) {
        const result = await find(`>=${since}`, "asc", page);
        items.push(...result.items);
        complete = result.items.length < COMMITS_PER_PAGE;
      }
      const upTo = complete
        ? now
        : Date.parse(items[items.length - 1].commit.author.date);
      await client.batch(
        [
          {
            sql: "delete from commits where member_id = ? and day > ?",
            args: [member.id, since],
          },
          ...insert(member.id, items),
          {
            sql: "update members set synced_at = ? where id = ?",
            args: [upTo, member.id],
          },
        ],
        "write",
      );
    }

    let cursor = member.syncedFrom ?? addDays(dayOf(now), 2);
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
      await client.batch(
        [
          ...insert(member.id, items),
          {
            sql: "update members set synced_from = ?, synced_at = coalesce(synced_at, ?) where id = ?",
            args: [cursor, now, member.id],
          },
        ],
        "write",
      );
    }
  } finally {
    await client.execute({
      sql: "update members set claimed_at = 0 where id = ?",
      args: [member.id],
    });
  }
}

let running: Promise<void> | null = null;

export function syncAll(from: string): Promise<void> {
  running ??= (async () => {
    const deadline = Date.now() + SYNC_BUDGET;
    await syncCalendars(deadline);
    for (const target of new Set([from, FIRST_DAY])) {
      for (const member of await readMembers()) {
        if (Date.now() < limitedUntil || Date.now() > deadline) return;
        if (isFresh(member, Date.now()) && covers(member.syncedFrom, target))
          continue;
        try {
          await syncMember(member, target, undefined, deadline);
        } catch (error) {
          if (!(error instanceof GitHubError)) throw error;
          if (error.reason === "limited") limitedUntil = error.retryAt;
          else console.error(`Couldn't sync ${member.login}: ${error.reason}`);
        }
      }
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

export async function syncNewcomer(
  id: number,
  from: string,
  auth: string,
): Promise<void> {
  const member = (await readMembers()).find((m) => m.id === id);
  if (!member) return;
  try {
    await syncCalendar(member.id, member.login);
    await syncMember(member, from, auth);
    await syncPast();
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
  }
}
