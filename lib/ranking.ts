import { addDays, dayOf, isOver } from "./dates.ts";
import { db } from "./db.ts";
import { currentDay, FIRST_DAY, LAST_DAY } from "./edition.ts";
import { bucket, span, type Period } from "./periods.ts";

/**
 * The leaderboard. One rule everywhere: the most commits in the period wins, and a tie is
 * shared. Everything is computed from the `daily` table, so nothing here can go stale.
 */

export type Person = { id: number; login: string; name: string };
export type Row = Person & {
  place: number;
  commits: number;
  activeDays: number;
  /** Finished days won within the period. */
  daysWon: number;
  /** Commits over the period, split into even steps: hours, days, weeks or months. */
  shape: number[];
};
export type Page<T> = { items: T[]; total: number; page: number; pages: number };
export type Winner = { start: string; people: Person[]; commits: number; field: number; total: number; over: boolean };

/** The latest day that has ended everywhere on Earth. */
export function lastFinishedDay(now = Date.now()): string {
  const today = dayOf(now);
  const yesterday = addDays(today, -1);
  return isOver(yesterday, now) ? yesterday : addDays(today, -2);
}

const RANKED = `
  with totals as (
    select member_id, sum(commits) as commits, count(*) as active
    from daily where day between ?1 and ?2 group by member_id
  ),
  ranked as (
    select *, rank() over (order by commits desc) as place, count(*) over () as people from totals
  ),
  days as (
    select member_id, rank() over (partition by day order by commits desc) as r
    from daily where day between ?1 and ?2 and day <= ?3
  ),
  wins as (select member_id, count(*) as won from days where r = 1 group by member_id)
  select m.id, m.login, m.name, ranked.place, ranked.commits, ranked.active, ranked.people,
         coalesce(wins.won, 0) as won
  from ranked join members m on m.id = ranked.member_id
  left join wins on wins.member_id = ranked.member_id`;

type Raw = Record<string, unknown>;
const person = (row: Raw): Person => ({ id: Number(row.id), login: String(row.login), name: String(row.name) });
const toRow = (row: Raw): Row => ({
  ...person(row), place: Number(row.place), commits: Number(row.commits),
  activeDays: Number(row.active), daysWon: Number(row.won), shape: [],
});

export async function ranking(
  period: Period, date: string, page: number, size: number, me?: number,
): Promise<Page<Row> & { me: Row | null }> {
  const client = await db();
  const { from, to } = span(period, date);
  const finished = lastFinishedDay();
  const list = async (at: number) => {
    const { rows } = await client.execute({
      sql: `${RANKED} order by ranked.place, m.joined_at, m.id limit ?4 offset ?5`,
      args: [from, to, finished, size, (at - 1) * size],
    });
    return rows as unknown as Raw[];
  };

  let at = Math.max(1, page);
  let rows = await list(at);
  if (rows.length === 0 && at > 1) rows = await list((at = 1));
  const total = rows.length ? Number(rows[0].people) : 0;
  const items = rows.map(toRow);

  let mine = items.find((row) => row.id === me) ?? null;
  if (me !== undefined && !mine) {
    const { rows: found } = await client.execute({ sql: `${RANKED} where m.id = ?4`, args: [from, to, finished, me] });
    mine = found.length ? toRow(found[0] as unknown as Raw) : null;
  }
  await addShapes(period, from, to, mine && !items.includes(mine) ? [...items, mine] : items);
  return { items, total, page: at, pages: Math.max(1, Math.ceil(total / size)), me: mine };
}

async function addShapes(period: Period, from: string, to: string, rows: Row[]) {
  if (rows.length === 0) return;
  const client = await db();
  const ids = rows.map((row) => row.id);
  const marks = ids.map(() => "?").join();
  const byId = new Map(rows.map((row) => [row.id, row]));

  if (period === "day") {
    const { rows: hours } = await client.execute({
      sql: `select member_id, cast(substr(authored_at, 12, 2) as integer) as step, count(*) as commits
            from commits where day = ? and member_id in (${marks}) group by member_id, step`,
      args: [from, ...ids],
    });
    for (const row of rows) row.shape = new Array(24).fill(0);
    for (const hour of hours) byId.get(Number(hour.member_id))!.shape[Number(hour.step)] = Number(hour.commits);
    return;
  }

  const { rows: days } = await client.execute({
    sql: `select member_id, day, commits from daily where day between ? and ? and member_id in (${marks})`,
    args: [from, to, ...ids],
  });
  const length = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  const steps = Math.min(length, 52);
  for (const row of rows) row.shape = new Array(steps).fill(0);
  for (const { member_id, day, commits } of days) {
    const index = Math.round((Date.parse(String(day)) - Date.parse(from)) / 86_400_000);
    const at = Math.min(steps - 1, Math.floor((index / length) * steps));
    byId.get(Number(member_id))!.shape[at] += Number(commits);
  }
}

/** Who won each past period, newest first. */
export async function winners(
  period: Exclude<Period, "year">, page: number, size: number, within = { from: FIRST_DAY, to: LAST_DAY },
): Promise<Page<Winner>> {
  const client = await db();
  const ranked = `
    with sums as (
      select ${bucket[period]} as start, member_id, sum(commits) as commits
      from daily where day between ?1 and ?2 group by start, member_id
    ),
    ranked as (
      select *, rank() over (partition by start order by commits desc) as r,
             count(*) over (partition by start) as field, sum(commits) over (partition by start) as total
      from sums
    ),
    best as (
      select start, group_concat(member_id) as ids, max(commits) as commits, max(field) as field, max(total) as total
      from ranked where r = 1 group by start
    )
    select *, count(*) over () as periods from best order by start desc limit ?3 offset ?4`;
  const list = async (at: number) =>
    (await client.execute({ sql: ranked, args: [within.from, within.to, size, (at - 1) * size] })).rows;

  let at = Math.max(1, page);
  let rows = await list(at);
  if (rows.length === 0 && at > 1) rows = await list((at = 1));
  const total = rows.length ? Number(rows[0].periods) : 0;

  const ids = [...new Set(rows.flatMap((row) => String(row.ids).split(",").map(Number)))];
  const people = new Map<number, Person>();
  if (ids.length) {
    const found = await client.execute({ sql: `select id, login, name from members where id in (${ids.map(() => "?").join()})`, args: ids });
    for (const row of found.rows) people.set(Number(row.id), person(row as unknown as Raw));
  }
  const finished = lastFinishedDay();
  return {
    items: rows.map((row) => {
      const start = String(row.start);
      return {
        start,
        people: String(row.ids).split(",").map((id) => people.get(Number(id))).filter((p) => p !== undefined),
        commits: Number(row.commits), field: Number(row.field), total: Number(row.total),
        over: span(period, start).to <= finished,
      };
    }),
    total, page: at, pages: Math.max(1, Math.ceil(total / size)),
  };
}

/** The latest day anyone committed, which is the most useful day to open on. */
export async function latestDay(): Promise<string> {
  const { rows } = await (await db()).execute({
    sql: "select max(day) as day from daily where day between ? and ?", args: [FIRST_DAY, LAST_DAY],
  });
  return rows[0]?.day ? String(rows[0].day) : currentDay();
}

export type DayCommit = { sha: string; time: string; repo: string; message: string; url: string };

/** What each of these people committed on one day, newest first, up to `limit` each. */
export async function dayCommits(day: string, ids: number[], limit: number): Promise<Map<number, DayCommit[]>> {
  const byMember = new Map<number, DayCommit[]>(ids.map((id) => [id, []]));
  if (ids.length === 0) return byMember;
  const { rows } = await (await db()).execute({
    sql: `select * from (
            select member_id, sha, authored_at, repo, message, url,
                   row_number() over (partition by member_id order by authored_at desc) as n
            from commits where day = ? and member_id in (${ids.map(() => "?").join()})
          ) where n <= ? order by member_id, n`,
    args: [day, ...ids, limit],
  });
  for (const row of rows) {
    byMember.get(Number(row.member_id))!.push({
      sha: String(row.sha), time: String(row.authored_at).slice(11, 16), repo: String(row.repo),
      message: String(row.message), url: String(row.url),
    });
  }
  return byMember;
}

/** A member's race record, for their recap. Null when they haven't joined. */
export async function raceRecord(login: string): Promise<{ daysWon: number; monthsWon: number } | null> {
  const client = await db();
  const { rows } = await client.execute({ sql: "select id from members where lower(login) = lower(?)", args: [login] });
  if (rows.length === 0) return null;
  const id = Number(rows[0].id);
  const finished = lastFinishedDay();
  const count = async (period: "day" | "month") => {
    const { rows: won } = await client.execute({
      sql: `with sums as (
              select ${bucket[period]} as start, member_id, sum(commits) as commits
              from daily where day between ?1 and ?2 group by start, member_id
            ), ranked as (select *, rank() over (partition by start order by commits desc) as r from sums)
            select start from ranked where r = 1 and member_id = ?3`,
      args: [FIRST_DAY, LAST_DAY, id],
    });
    return won.filter((row) => span(period, String(row.start)).to <= finished).length;
  };
  const [daysWon, monthsWon] = await Promise.all([count("day"), count("month")]);
  return { daysWon, monthsWon };
}
