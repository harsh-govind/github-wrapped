import "server-only";

import { cacheLife } from "next/cache";

import {
  BOARD_CACHE_LIFE,
  EXACT_VERSION_LIMIT,
  VERSION_WINDOW,
} from "@/constants";
import { prisma } from "@/lib/db/prisma";
import { ranking, winners } from "@/lib/leaderboard/data";
import { yearSpan } from "@/lib/utils/edition";
import type { Period } from "@/types";

export async function boardVersion(): Promise<string> {
  const { _count, _max } = await prisma.developer.aggregate({
    _count: true,
    _max: { calendarReadAt: true },
  });
  if (_count > EXACT_VERSION_LIMIT) {
    return `w${Math.floor(Date.now() / VERSION_WINDOW)}`;
  }
  return `${_count}-${_max.calendarReadAt?.getTime() ?? 0}`;
}

export async function cachedRanking(
  version: string,
  period: Period,
  date: string,
  page: number,
  size: number,
  me?: number,
) {
  "use cache";
  cacheLife(BOARD_CACHE_LIFE);
  return ranking(period, date, page, size, me);
}

export async function cachedWinners(
  version: string,
  period: Exclude<Period, "year">,
  page: number,
  size: number,
  year: number,
) {
  "use cache";
  cacheLife(BOARD_CACHE_LIFE);
  return winners(period, page, size, yearSpan(year));
}
