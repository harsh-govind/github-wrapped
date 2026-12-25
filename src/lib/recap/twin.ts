import "server-only";

import { cacheLife } from "next/cache";

import {
  FIRST_DAY,
  LAST_DAY,
  TWIN_CACHE_LIFE,
  TWIN_CANDIDATES,
  WEEKDAY_NAMES,
} from "@/constants";
import { prisma } from "@/lib/db/prisma";
import { closestRhythm } from "@/lib/recap/rhythm";
import { longMonth, weekday } from "@/lib/utils/dates";
import type { Rhythm, Twin, Year } from "@/types";

async function readRhythms(): Promise<Rhythm[]> {
  "use cache";
  cacheLife(TWIN_CACHE_LIFE);
  const developers = await prisma.developer.findMany({
    orderBy: { calendarReadAt: { sort: "desc", nulls: "last" } },
    take: TWIN_CANDIDATES,
    select: { id: true, login: true },
  });
  const rows = await prisma.$queryRawUnsafe<
    { developerId: number; month: string; day: string; count: number }[]
  >(
    `select developerId, substr(day, 6, 2) as month, strftime('%w', day) as day, sum(count) as count
     from contribution where day between ?1 and ?2
     group by developerId, month, strftime('%w', day)`,
    FIRST_DAY,
    LAST_DAY,
  );
  const rhythms = new Map<number, Rhythm>(
    developers.map(({ id, login }) => [
      id,
      {
        id,
        login,
        total: 0,
        months: new Array<number>(12).fill(0),
        weekdays: new Array<number>(7).fill(0),
      },
    ]),
  );
  for (const row of rows) {
    const rhythm = rhythms.get(Number(row.developerId));
    if (!rhythm) continue;
    const count = Number(row.count);
    rhythm.total += count;
    rhythm.months[Number(row.month) - 1] += count;
    rhythm.weekdays[(Number(row.day) + 6) % 7] += count;
  }
  return [...rhythms.values()].filter(({ total }) => total > 0);
}

export async function findTwin({ profile, days, stats }: Year) {
  if (stats.total === 0) return null;
  const mine: Rhythm = {
    id: profile.id ?? 0,
    login: profile.login,
    total: stats.total,
    months: new Array<number>(12).fill(0),
    weekdays: new Array<number>(7).fill(0),
  };
  for (const { date, count } of days) {
    mine.months[Number(date.slice(5, 7)) - 1] += count;
    mine.weekdays[weekday(date)] += count;
  }
  const others = (await readRhythms()).filter(
    ({ login }) => login.toLowerCase() !== profile.login.toLowerCase(),
  );
  const closest = closestRhythm(mine, others);
  if (!closest) return null;
  const { rhythm, match } = closest;
  const top = (values: number[]) => values.indexOf(Math.max(...values));
  const month = (index: number) =>
    longMonth(`2026-${String(index + 1).padStart(2, "0")}-01`);
  const twin: Twin = {
    id: rhythm.id,
    login: rhythm.login,
    total: rhythm.total,
    match,
    shared:
      top(rhythm.weekdays) === top(mine.weekdays)
        ? `You both do the most on ${WEEKDAY_NAMES[top(mine.weekdays)]}s.`
        : top(rhythm.months) === top(mine.months)
          ? `${month(top(mine.months))} was the biggest month for both of you.`
          : "Your months and weekdays rise and fall together.",
  };
  return twin;
}
