import "server-only";

import { cacheLife } from "next/cache";

import {
  BOARD_CACHE_LIFE,
  FEATURED,
  WALL_SIZE,
  WEEKDAY_NAMES,
  YEAR,
} from "@/constants";
import { prisma } from "@/lib/db/prisma";
import { weekday } from "@/lib/utils/dates";
import { yearSpan } from "@/lib/utils/edition";
import type { BoardTotals, Featured } from "@/types";

const thisYear = () => {
  const { from, to } = yearSpan(YEAR);
  return { gte: from, lte: to };
};

export async function boardTotals(
  version: string,
  today: string,
): Promise<BoardTotals> {
  "use cache";
  cacheLife(BOARD_CACHE_LIFE);
  const [groups, developers] = await Promise.all([
    prisma.contribution.groupBy({
      by: ["day"],
      _sum: { count: true },
      where: { day: thisYear() },
    }),
    prisma.developer.count(),
  ]);
  const byDay = new Map(groups.map(({ day, _sum }) => [day, _sum.count ?? 0]));
  const sorted = [...byDay.values()].sort((a, b) => a - b);
  const mark = (part: number) => sorted[Math.floor(sorted.length * part)] ?? 0;
  const marks = [mark(0.25), mark(0.5), mark(0.75)];
  const byWeekday = new Array<number>(7).fill(0);
  const days: BoardTotals["days"] = [];
  let total = 0;
  let busiest = { date: today, count: 0 };
  for (
    let at = Date.parse(`${YEAR}-01-01T00:00:00Z`);
    at <= Date.parse(`${today}T00:00:00Z`);
    at += 86_400_000
  ) {
    const date = new Date(at).toISOString().slice(0, 10);
    const count = byDay.get(date) ?? 0;
    total += count;
    byWeekday[weekday(date)] += count;
    if (count > busiest.count) busiest = { date, count };
    const level = count ? 1 + marks.filter((value) => count > value).length : 0;
    days.push({ date, count, level });
  }
  return {
    days,
    total,
    developers,
    busiest,
    weekday: WEEKDAY_NAMES[byWeekday.indexOf(Math.max(...byWeekday))],
    weekendShare: total ? (byWeekday[5] + byWeekday[6]) / total : 0,
  };
}

export async function featuredDevelopers(version: string): Promise<Featured[]> {
  "use cache";
  cacheLife(BOARD_CACHE_LIFE);
  const developers = await prisma.developer.findMany({
    where: { loginKey: { in: FEATURED.map(({ login }) => login) } },
    select: {
      id: true,
      login: true,
      loginKey: true,
      contributions: { where: { day: thisYear() } },
    },
  });
  return FEATURED.flatMap(({ login, known }) => {
    const found = developers.find(({ loginKey }) => loginKey === login);
    if (!found) return [];
    const shape = new Array<number>(26).fill(0);
    let count = 0;
    for (const { day, count: amount } of found.contributions) {
      const at =
        (Date.parse(day) - Date.parse(`${YEAR}-01-01`)) / (14 * 86_400_000);
      shape[Math.min(25, Math.floor(at))] += amount;
      count += amount;
    }
    return [{ id: found.id, login: found.login, known, count, shape }];
  });
}

export async function wallOfDevelopers(version: string) {
  "use cache";
  cacheLife(BOARD_CACHE_LIFE);
  const developers = await prisma.developer.findMany({
    orderBy: { viewedAt: { sort: "desc", nulls: "last" } },
    take: WALL_SIZE,
    select: { id: true, login: true },
  });
  const sums = await prisma.contribution.groupBy({
    by: ["developerId"],
    _sum: { count: true },
    where: {
      day: thisYear(),
      developerId: { in: developers.map(({ id }) => id) },
    },
  });
  const counts = new Map(
    sums.map(({ developerId, _sum }) => [developerId, _sum.count ?? 0]),
  );
  return developers.flatMap((developer) => {
    const count = counts.get(developer.id) ?? 0;
    return count ? [{ ...developer, count }] : [];
  });
}
