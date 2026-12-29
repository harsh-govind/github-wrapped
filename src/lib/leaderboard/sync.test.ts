import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";

import { prepareTestDatabase } from "@/lib/db/test-database";

const stopDatabase = await prepareTestDatabase();
const { prisma } = await import("@/lib/db/prisma");
after(async () => {
  await prisma.$disconnect();
  await stopDatabase();
});
const { covers, isLoading, missingFrom, recordDeveloper, syncAll, syncPast } =
  await import("@/lib/leaderboard/sync");
const { searchBudgets } = await import("@/lib/github/search-budget");
const { addDays, dayOf } = await import("@/lib/utils/dates");

type Commit = { sha: string; at: string };
let remote: Commit[] = [];
let failAfter = Infinity;
let searches = 0;

globalThis.fetch = (async (input: string) => {
  const url = new URL(input);
  if (url.pathname.endsWith("/contributions")) {
    const year = url.searchParams.get("from")!.slice(0, 4);
    return new Response(`<td data-date="${year}-01-05" id="d1" data-level="2"></td><td data-date="${year}-01-06" id="d2" data-level="0"></td>
      <tool-tip for="d1">1,204 contributions on January 5th.</tool-tip><tool-tip for="d2">No contributions on January 6th.</tool-tip>`);
  }
  if (url.pathname.endsWith("/orgs")) return Response.json([{ login: "acme" }]);
  if (url.pathname === "/search/issues")
    return Response.json({ total_count: 0, items: [] });
  if (++searches > failAfter)
    return new Response("", {
      status: 403,
      headers: { "retry-after": "0.001" },
    });
  const q = url.searchParams.get("q")!;
  assert.match(q, /user:ada org:acme/);
  const [, op, bound] = q.match(/author-date:(<=|>=)(\S+)/)!;
  const matches = remote
    .filter((c) =>
      op === "<="
        ? dayOf(Date.parse(c.at)) <= bound
        : dayOf(Date.parse(c.at)) >= bound,
    )
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  if (url.searchParams.get("order") === "desc") matches.reverse();
  const page = Number(url.searchParams.get("page"));
  return Response.json({
    total_count: matches.length,
    items: matches.slice((page - 1) * 100, page * 100).map((c) => ({
      sha: c.sha,
      html_url: "https://github.com/x",
      commit: { message: "One\nTwo", author: { date: c.at } },
      repository: { full_name: "ada/engine" },
    })),
  });
}) as typeof fetch;

const today = dayOf(Date.now());
const rows = async () =>
  (await prisma.commit.findMany({ orderBy: { sha: "asc" } })).map(
    ({ sha, day }) => `${sha} ${day}`,
  );
const ada = () => prisma.developer.findUniqueOrThrow({ where: { id: 1 } });
const anHourAgo = () => new Date(Date.now() - 3_600_000);

beforeEach(async () => {
  remote = [];
  failAfter = Infinity;
  searches = 0;
  searchBudgets.clear();
  await prisma.developer.deleteMany();
  await prisma.hiddenDeveloper.deleteMany();
  await prisma.developer.create({
    data: {
      id: 1,
      login: "ada",
      loginKey: "ada",
      name: "Ada",
      joinedAt: new Date(1),
    },
  });
});

test("stores commits under the author's local day", async () => {
  remote = [
    { sha: "a", at: `${addDays(today, -3)}T23:30:00.000-08:00` },
    { sha: "b", at: `${addDays(today, -3)}T01:00:00.000+05:30` },
  ];
  await syncAll(addDays(today, -10));
  assert.deepEqual(await rows(), [
    `a ${addDays(today, -3)}`,
    `b ${addDays(today, -3)}`,
  ]);
  assert.equal((await ada()).commitsFrom, "");
  assert.equal(await isLoading(1), false);
});

test("reads days with more commits than one page", async () => {
  remote = Array.from({ length: 350 }, (_, i) => ({
    sha: `c${i}`,
    at: new Date(
      Date.parse(`${addDays(today, -2)}T10:00:00Z`) + i * 1000,
    ).toISOString(),
  }));
  await syncAll(addDays(today, -20));
  assert.equal((await rows()).length, 350);
});

test("a rate limit pauses the walk and the next visit resumes it", async () => {
  remote = Array.from({ length: 500 }, (_, i) => ({
    sha: `c${i}`,
    at: `${addDays(today, -i)}T12:00:00Z`,
  }));
  failAfter = 2;
  await syncAll(addDays(today, -450));
  const partial = (await rows()).length;
  assert.ok(partial > 100 && partial < 250, String(partial));
  assert.equal(covers((await ada()).commitsFrom, addDays(today, -450)), false);
  failAfter = Infinity;
  searchBudgets.clear();
  await new Promise((r) => setTimeout(r, 10));
  await syncAll(addDays(today, -450));
  assert.ok((await rows()).length >= 450);
});

test("picks up new commits and drops ones that were force-pushed away", async () => {
  remote = [
    { sha: "old", at: `${addDays(today, -40)}T12:00:00Z` },
    { sha: "before-amend", at: `${today}T00:00:01Z` },
  ];
  await syncAll(addDays(today, -60));
  await prisma.developer.update({
    where: { id: 1 },
    data: { commitsReadAt: anHourAgo() },
  });
  remote = [remote[0], { sha: "after-amend", at: `${today}T00:00:01Z` }];
  await syncAll(addDays(today, -60));
  assert.deepEqual(
    (await rows()).map((r) => r.split(" ")[0]),
    ["after-amend", "old"],
  );
});

test("contributions come from the calendar, whatever the commits say", async () => {
  assert.equal(await isLoading(1), true);
  remote = [{ sha: "a", at: `${addDays(today, -3)}T12:00:00Z` }];
  await syncAll(addDays(today, -10));
  const counts = await prisma.contribution.findMany();
  assert.deepEqual(
    counts.map(({ day, count }) => [day, count]),
    [["2026-01-05", 1204]],
  );
  assert.equal(await isLoading(1), false);
});

test("looking someone up lists them, without reading their commits", async () => {
  const bob = { id: 2, login: "bob", name: "Bob" };
  const bobs = () =>
    prisma.contribution.findMany({
      where: { developerId: 2 },
      include: { developer: true },
    });
  assert.equal(
    await recordDeveloper(bob, [
      { date: "2026-02-01", count: 3 },
      { date: "2026-02-02", count: 0 },
    ]),
    true,
  );
  await recordDeveloper(bob, [{ date: "2026-02-01", count: 1 }]);
  assert.deepEqual(
    (await bobs()).map(({ count }) => count),
    [3],
  );

  await prisma.developer.update({
    where: { id: 2 },
    data: { calendarReadAt: anHourAgo() },
  });
  await recordDeveloper({ ...bob, login: "Bobby" }, [
    { date: "2026-02-01", count: 4 },
  ]);
  await syncAll(addDays(today, -10));
  assert.deepEqual(
    (await bobs()).map(({ developer, day, count }) => [
      developer.loginKey,
      day,
      count,
    ]),
    [["bobby", "2026-02-01", 4]],
  );
  assert.equal(await prisma.commit.count({ where: { developerId: 2 } }), 0);

  await prisma.hiddenDeveloper.create({ data: { id: 3 } });
  await recordDeveloper({ id: 3, login: "cyd", name: "Cyd" }, [
    { date: "2026-02-01", count: 9 },
  ]);
  assert.equal(await prisma.developer.count({ where: { id: 3 } }), 0);
});

test("finished years are read once and survive a sync of this one", async () => {
  assert.equal(await missingFrom(2025), 1);
  await syncPast(2023);
  assert.deepEqual([await missingFrom(2025), await missingFrom(2022)], [0, 0]);
  await syncAll(addDays(today, -10));
  const counts = await prisma.contribution.findMany({
    orderBy: { day: "asc" },
  });
  assert.deepEqual(
    counts.map(({ day, count }) => [day, count]),
    [2022, 2023, 2024, 2025, 2026].map((year) => [`${year}-01-05`, 1204]),
  );
});
