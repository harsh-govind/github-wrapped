import "server-only";

import { HERE_FOR, LATEST_RECAPS, WEEK_MS } from "@/constants";
import { prisma } from "@/lib/db/prisma";
import { findDeveloper } from "@/lib/leaderboard/data";
import { placeOf } from "@/lib/live/zones";
import type { CheckIn, Live, LivePlace } from "@/types";

export async function checkIn({ id, zone, login }: CheckIn): Promise<void> {
  const seenAt = new Date();
  const [developer, visit] = await Promise.all([
    login ? findDeveloper(login) : null,
    prisma.visit.findUnique({ where: { id }, select: { watchingId: true } }),
  ]);
  const watchingId = developer?.id ?? null;
  await prisma.visit.upsert({
    where: { id },
    create: { id, zone: placeOf(zone) ? zone : "", seenAt, watchingId },
    update: { seenAt, watchingId },
  });
  if (watchingId !== null && visit?.watchingId !== watchingId) {
    await prisma.developer.updateMany({
      where: { id: watchingId },
      data: { viewedAt: seenAt },
    });
  }
}

export async function readLive(now = Date.now()): Promise<Live> {
  const since = new Date(now - WEEK_MS);
  const present = {
    seenAt: { gt: new Date(now - HERE_FOR) },
  };
  const [week, here, watching, latest, people] = await Promise.all([
    prisma.visit.groupBy({
      by: ["zone"],
      _count: true,
      where: { seenAt: { gt: since } },
    }),
    prisma.visit.groupBy({ by: ["zone"], _count: true, where: present }),
    prisma.visit.count({ where: { ...present, watchingId: { not: null } } }),
    prisma.developer.findMany({
      where: { viewedAt: { not: null } },
      orderBy: { viewedAt: "desc" },
      take: LATEST_RECAPS,
      select: { id: true, login: true, viewedAt: true },
    }),
    prisma.developer.count(),
    prisma.visit.deleteMany({ where: { seenAt: { lt: since } } }),
  ]);

  const hereByZone = new Map(here.map(({ zone, _count }) => [zone, _count]));
  const places = new Map<string, LivePlace>();
  for (const { zone, _count } of week) {
    const place = placeOf(zone);
    if (!place) continue;
    const key = `${place.lat} ${place.lon}`;
    const known = places.get(key) ?? { ...place, now: 0, week: 0 };
    places.set(key, {
      ...known,
      now: known.now + (hereByZone.get(zone) ?? 0),
      week: known.week + _count,
    });
  }
  const sum = (groups: { _count: number }[]) =>
    groups.reduce((total, { _count }) => total + _count, 0);
  return {
    here: sum(here),
    watching,
    week: sum(week),
    people,
    places: [...places.values()].sort((a, b) => b.week - a.week),
    latest: latest.map(({ id, login, viewedAt }) => ({
      id,
      login,
      secondsAgo: Math.max(0, Math.round((now - viewedAt!.getTime()) / 1000)),
    })),
  };
}
