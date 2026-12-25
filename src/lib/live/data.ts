import "server-only";

import { HERE_FOR, WEEK_MS } from "@/constants";
import { prisma } from "@/lib/db/prisma";
import { placeOf } from "@/lib/live/zones";
import type { CheckIn, Live, LivePlace } from "@/types";

export async function checkIn({
  id,
  zone,
  isWatching,
}: CheckIn): Promise<void> {
  const seenAt = new Date();
  await prisma.visit.upsert({
    where: { id },
    create: { id, zone: placeOf(zone) ? zone : "", seenAt, isWatching },
    update: { seenAt, isWatching },
  });
}

export async function readLive(now = Date.now()): Promise<Live> {
  const since = new Date(now - WEEK_MS);
  const present = {
    seenAt: { gt: new Date(now - HERE_FOR) },
  };
  const [week, here, watching, people] = await Promise.all([
    prisma.visit.groupBy({
      by: ["zone"],
      _count: true,
      where: { seenAt: { gt: since } },
    }),
    prisma.visit.groupBy({ by: ["zone"], _count: true, where: present }),
    prisma.visit.count({ where: { ...present, isWatching: true } }),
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
  };
}
