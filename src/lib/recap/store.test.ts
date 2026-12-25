import assert from "node:assert/strict";
import { after, test } from "node:test";

import { prepareTestDatabase } from "@/lib/db/test-database";
import { summarize } from "@/lib/recap/milestones";
import type { Year } from "@/types";

const stopDatabase = await prepareTestDatabase();
const { prisma } = await import("@/lib/db/prisma");
after(async () => {
  await prisma.$disconnect();
  await stopDatabase();
});
const { readRecap, rememberRecap } = await import("@/lib/recap/store");

const days = [{ date: "2026-02-01", count: 3, level: 2 }];
const repo = {
  fullName: "ada/engine",
  url: "https://github.com/ada/engine",
  stars: 5,
  fork: false,
  language: "Ada",
};
const year = (id: number, login: string): Year => ({
  year: 2026,
  profile: {
    id,
    login,
    name: login,
    avatar: "a.png",
    kind: "User",
    createdAt: "2020-01-01",
  },
  days,
  stats: summarize(days),
  milestones: [],
  repos: [
    { ...repo, description: "New", createdAt: "2026-01-02" },
    { ...repo, description: "Old", createdAt: "2019-01-02" },
  ],
  pulls: { total: 1, merged: 1, issues: 0, earliest: [] },
  commits: null,
});

test("a recap is saved once opened and comes back the same", async () => {
  assert.equal(await readRecap("ada"), null);
  await rememberRecap(year(1, "Ada"));
  const saved = await readRecap("ADA");
  assert.deepEqual(saved?.parts.days, days);
  assert.deepEqual(
    saved?.parts.repos?.map(({ description }) => description),
    ["New", null],
  );
  assert.equal(saved?.parts.pulls?.merged, 1);
  assert.equal(await prisma.developer.count(), 1);
});

test("people who left are not saved, and leaving removes the recap", async () => {
  await prisma.developer.delete({ where: { id: 1 } });
  assert.equal(await readRecap("ada"), null);
  await prisma.hiddenDeveloper.create({ data: { id: 1 } });
  await rememberRecap(year(1, "Ada"));
  assert.equal(await readRecap("ada"), null);
  assert.equal(await prisma.recap.count(), 0);
});
