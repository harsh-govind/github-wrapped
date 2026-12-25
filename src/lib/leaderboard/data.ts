import "server-only";

import { FIRST_DAY, LAST_DAY, YEAR } from "@/constants";
import { prisma } from "@/lib/db/prisma";
import { RANKED_SQL, winnersSql, wonPeriodsSql } from "@/lib/leaderboard/sql";
import { span } from "@/lib/leaderboard/periods";
import { addDays, dayOf, daysBetween, isOver } from "@/lib/utils/dates";
import { yearSpan } from "@/lib/utils/edition";
import type {
  DayCommit,
  Page,
  Period,
  Person,
  RankingPage,
  RankingRow,
  RawRow,
  Winner,
} from "@/types";

export function lastFinishedDay(now = Date.now()): string {
  const today = dayOf(now);
  const yesterday = addDays(today, -1);
  return isOver(yesterday, now) ? yesterday : addDays(today, -2);
}

const query = (sql: string, ...values: unknown[]) =>
  prisma.$queryRawUnsafe<RawRow[]>(sql, ...values);

const toPerson = (row: RawRow): Person => ({
  id: Number(row.id),
  login: String(row.login),
  name: String(row.name),
});

const toRow = (row: RawRow): RankingRow => ({
  ...toPerson(row),
  place: Number(row.place),
  count: Number(row.count),
  activeDays: Number(row.active),
  daysWon: Number(row.won),
  shape: [],
});

export async function ranking(
  period: Period,
  date: string,
  page: number,
  size: number,
  me?: number,
): Promise<RankingPage> {
  const { from, to } = span(period, date);
  const finished = lastFinishedDay();
  const list = (at: number) =>
    query(
      `${RANKED_SQL} order by ranked.place, d."joinedAt" is null, d."joinedAt", d.id limit $4 offset $5`,
      from,
      to,
      finished,
      size,
      (at - 1) * size,
    );

  let at = Math.max(1, page);
  let rows = await list(at);
  if (rows.length === 0 && at > 1) rows = await list((at = 1));
  const total = rows.length ? Number(rows[0].people) : 0;
  const items = rows.map(toRow);

  let mine = items.find((row) => row.id === me) ?? null;
  if (me !== undefined && !mine) {
    const found = await query(
      `${RANKED_SQL} where d.id = $4`,
      from,
      to,
      finished,
      me,
    );
    mine = found.length ? toRow(found[0]) : null;
  }
  const shown = mine && !items.includes(mine) ? [...items, mine] : items;
  await addShapes(period, from, to, shown);
  return {
    items,
    total,
    page: at,
    pages: Math.max(1, Math.ceil(total / size)),
    me: mine,
  };
}

async function addShapes(
  period: Period,
  from: string,
  to: string,
  rows: RankingRow[],
) {
  if (rows.length === 0 || period === "day") return;
  const byId = new Map(rows.map((row) => [row.id, row]));
  const days = await prisma.contribution.findMany({
    where: {
      developerId: { in: [...byId.keys()] },
      day: { gte: from, lte: to },
    },
  });
  const length = daysBetween(from, to) + 1;
  const steps = Math.min(length, 52);
  for (const row of rows) row.shape = new Array(steps).fill(0);
  for (const { developerId, day, count } of days) {
    const step = Math.floor((daysBetween(from, day) / length) * steps);
    byId.get(developerId)!.shape[Math.min(steps - 1, step)] += count;
  }
}

export async function winners(
  period: Exclude<Period, "year">,
  page: number,
  size: number,
  within = yearSpan(YEAR),
): Promise<Page<Winner>> {
  const list = (at: number) =>
    query(winnersSql(period), within.from, within.to, size, (at - 1) * size);

  let at = Math.max(1, page);
  let rows = await list(at);
  if (rows.length === 0 && at > 1) rows = await list((at = 1));
  const total = rows.length ? Number(rows[0].periods) : 0;

  const idsOf = (row: RawRow) => String(row.ids).split(",").map(Number);
  const people = new Map(
    (
      await prisma.developer.findMany({
        where: { id: { in: [...new Set(rows.flatMap(idsOf))] } },
        select: { id: true, login: true, name: true },
      })
    ).map((person) => [person.id, person]),
  );
  const finished = lastFinishedDay();
  return {
    items: rows.map((row) => {
      const start = String(row.start);
      return {
        start,
        people: idsOf(row)
          .map((id) => people.get(id))
          .filter((person) => person !== undefined),
        count: Number(row.count),
        field: Number(row.field),
        total: Number(row.total),
        over: span(period, start).to <= finished,
      };
    }),
    total,
    page: at,
    pages: Math.max(1, Math.ceil(total / size)),
  };
}

export async function latestDay(year: number, otherwise: string) {
  const { from, to } = yearSpan(year);
  const { _max } = await prisma.contribution.aggregate({
    _max: { day: true },
    where: { day: { gte: from, lte: to } },
  });
  return _max.day ?? otherwise;
}

export async function dayCommits(
  day: string,
  ids: number[],
  limit: number,
): Promise<Map<number, DayCommit[]>> {
  const byDeveloper = new Map<number, DayCommit[]>(ids.map((id) => [id, []]));
  if (ids.length === 0) return byDeveloper;
  const commits = await prisma.commit.findMany({
    where: { day, developerId: { in: ids } },
    orderBy: { authoredAt: "desc" },
  });
  for (const { developerId, sha, authoredAt, repo, message, url } of commits) {
    const list = byDeveloper.get(developerId)!;
    if (list.length === limit) continue;
    list.push({ sha, time: authoredAt.slice(11, 16), repo, message, url });
  }
  return byDeveloper;
}

export async function findDeveloper(login: string) {
  return prisma.developer.findFirst({
    where: { loginKey: login.toLowerCase() },
    select: { id: true, login: true, name: true },
  });
}

export async function raceRecord(login: string) {
  const developer = await findDeveloper(login);
  if (!developer) return null;
  const finished = lastFinishedDay();
  const count = async (period: "day" | "month") => {
    const won = await query(
      wonPeriodsSql(period),
      FIRST_DAY,
      LAST_DAY,
      developer.id,
    );
    return won.filter((row) => span(period, String(row.start)).to <= finished)
      .length;
  };
  const [daysWon, monthsWon] = await Promise.all([
    count("day"),
    count("month"),
  ]);
  return { daysWon, monthsWon };
}
