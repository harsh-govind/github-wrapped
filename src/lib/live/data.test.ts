import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { prepareTestDatabase } from "@/lib/db/test-database";

const stopDatabase = await prepareTestDatabase();
const { prisma } = await import("@/lib/db/prisma");
after(async () => {
  await prisma.$disconnect();
  await stopDatabase();
});
const { checkIn, readLive } = await import("@/lib/live/data");
const { landPoints } = await import("@/lib/live/land");

before(async () => {
  await prisma.developer.create({
    data: { id: 1, login: "ada", loginKey: "ada", name: "Ada" },
  });
});

test("counts tabs and countries, and never says who", async () => {
  const visit = { isWatching: false };
  await checkIn({ ...visit, id: "a", zone: "Asia/Calcutta" });
  await checkIn({ id: "a", zone: "Asia/Calcutta", isWatching: true });
  await checkIn({ ...visit, id: "b", zone: "Asia/Kolkata" });
  await checkIn({ ...visit, id: "c", zone: "UTC" });
  const live = await readLive();
  assert.deepEqual(live, {
    here: 3,
    watching: 1,
    week: 3,
    people: 1,
    places: [{ country: "IN", lat: 22.5, lon: 88.4, now: 2, week: 2 }],
  });

  const later = await readLive(Date.now() + 60_000);
  assert.deepEqual([later.here, later.week, later.places[0].now], [0, 3, 0]);
  assert.equal((await readLive(Date.now() + 8 * 86_400_000)).week, 0);
});

test("the globe has land where there is land", () => {
  const near = (lat: number, lon: number) =>
    landPoints().some(([a, b]) => Math.hypot(a - lat, b - lon) < 1.5);
  assert.deepEqual(
    [near(22, 79), near(47, 2), near(-25, 134), near(0, -30), near(-40, 90)],
    [true, true, true, false, false],
  );
});
