import assert from "node:assert/strict";
import { before, test } from "node:test";

import { prepareTestDatabase } from "@/lib/db/test-database";

await prepareTestDatabase();
const { prisma } = await import("@/lib/db/prisma");
const { checkIn, readLive } = await import("@/lib/live/data");
const { landPoints } = await import("@/lib/live/land");

before(async () => {
  await prisma.developer.createMany({
    data: ["ada", "bob"].map((login, i) => ({
      id: i + 1,
      login,
      loginKey: login,
      name: login,
    })),
  });
});

test("counts tabs, recaps being watched and where they are", async () => {
  await checkIn({ id: "a", zone: "Asia/Calcutta", login: "ADA" });
  await checkIn({ id: "a", zone: "Asia/Calcutta", login: "ada" });
  await checkIn({
    id: "b",
    zone: "Asia/Kolkata",
    login: "nobody-by-this-name",
  });
  await checkIn({ id: "c", zone: "UTC", login: null });
  const live = await readLive();
  assert.deepEqual(
    [live.here, live.watching, live.week, live.people],
    [3, 1, 3, 2],
  );
  assert.deepEqual(live.places, [
    { country: "IN", lat: 22.5, lon: 88.4, now: 2, week: 2 },
  ]);
  assert.deepEqual(
    live.latest.map(({ login }) => login),
    ["ada"],
  );

  const later = await readLive(Date.now() + 60_000);
  assert.deepEqual([later.here, later.week, later.places[0].now], [0, 3, 0]);
  assert.equal((await readLive(Date.now() + 8 * 86_400_000)).week, 0);
});

test("a recap only counts as opened when it is opened", async () => {
  const visit = { id: "d", zone: "Europe/Paris", login: "bob" };
  const viewedAt = new Date(5);
  await checkIn(visit);
  await prisma.developer.update({ where: { id: 2 }, data: { viewedAt } });
  await checkIn(visit);
  const bob = await prisma.developer.findUniqueOrThrow({ where: { id: 2 } });
  assert.deepEqual(bob.viewedAt, viewedAt);
});

test("the globe has land where there is land", () => {
  const near = (lat: number, lon: number) =>
    landPoints().some(([a, b]) => Math.hypot(a - lat, b - lon) < 1.5);
  assert.deepEqual(
    [near(22, 79), near(47, 2), near(-25, 134), near(0, -30), near(-40, 90)],
    [true, true, true, false, false],
  );
});
