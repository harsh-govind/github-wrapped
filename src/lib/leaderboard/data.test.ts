import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { before, test } from "node:test";

process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "recap-")), "test.db")}`;
const { db } = await import("@/lib/db/client");
const { ranking, winners, raceRecord, dayCommits } =
  await import("@/lib/leaderboard/data");
const { span, step, periodTitle } = await import("@/lib/leaderboard/periods");
const { findBadges } = await import("@/lib/recap/badges");
const { summarize } = await import("@/lib/recap/milestones");

const DAILY: [number, string, number][] = [
  [1, "2026-03-02", 5],
  [2, "2026-03-02", 2],
  [1, "2026-03-03", 1],
  [2, "2026-03-03", 9],
  [1, "2026-03-04", 4],
  [2, "2026-03-04", 4],
  [1, "2026-03-09", 1],
  [3, "2026-04-01", 30],
  [3, "2025-12-31", 999], // another year, so it must never count towards this one
];
before(async () => {
  const client = await db();
  await client.batch(
    [
      ...["ada", "bob", "cyd"].map((login, i) => ({
        sql: "insert into members (id, login, name, joined_at) values (?, ?, ?, ?)",
        args: [i + 1, login, login, i + 1],
      })),
      ...DAILY.flatMap(([id, day, n]) => [
        {
          sql: "insert into contributions (member_id, day, count) values (?, ?, ?)",
          args: [id, day, n],
        },
        ...Array.from({ length: n }, (_, i) => ({
          sql: "insert into commits (member_id, sha, day, authored_at, repo, message, url) values (?, ?, ?, ?, 'a/b', 'm', 'u')",
          args: [
            id,
            `${day}-${i}`,
            day,
            `${day}T${String(9 + (i % 3)).padStart(2, "0")}:00:00Z`,
          ],
        })),
      ]),
    ],
    "write",
  );
});

test("periods stay inside the edition", () => {
  assert.deepEqual(span("week", "2026-12-24"), {
    from: "2026-12-21",
    to: "2026-12-27",
  });
  assert.deepEqual(span("week", "2026-01-02"), {
    from: "2026-01-01",
    to: "2026-01-04",
  });
  assert.deepEqual(span("week", "2026-12-30"), {
    from: "2026-12-28",
    to: "2026-12-31",
  });
  assert.deepEqual(span("year", "2026-05-05"), {
    from: "2026-01-01",
    to: "2026-12-31",
  });
  assert.equal(step("week", "2026-01-08", -1), "2026-01-01");
  assert.equal(step("week", "2026-01-02", -1), null);
  assert.equal(step("month", "2026-12-24", 1), null);
  assert.equal(step("day", "2026-01-01", -1), null);
  assert.deepEqual(span("week", "2025-01-02"), {
    from: "2025-01-01",
    to: "2025-01-05",
  });
  assert.equal(step("month", "2025-12-24", 1), null);
  assert.equal(periodTitle("week", "2026-12-24"), "December 21 to 27");
  assert.equal(periodTitle("week", "2026-04-01"), "March 30 to April 5");
});

test("ranking by commits, with ties, days won and pages", async () => {
  const day = await ranking("day", "2026-03-04", 1, 10);
  assert.deepEqual(
    day.items.map((r) => [r.login, r.place, r.daysWon]),
    [
      ["ada", 1, 1],
      ["bob", 1, 1],
    ],
  );

  const month = await ranking("month", "2026-03-20", 1, 10);
  assert.deepEqual(
    month.items.map((r) => [r.login, r.count, r.daysWon, r.activeDays]),
    [
      ["bob", 15, 2, 3],
      ["ada", 11, 3, 4],
    ],
  );
  assert.equal(
    month.items[0].shape.reduce((a, b) => a + b),
    15,
  );

  const second = await ranking("year", "2026-01-01", 2, 2, 3);
  assert.deepEqual(
    [
      second.items.map((r) => r.login),
      second.total,
      second.pages,
      second.me?.place,
    ],
    [["ada"], 3, 2, 1],
  );
  assert.equal((await ranking("year", "2026-01-01", 99, 2)).page, 1);
  assert.equal((await ranking("day", "2026-01-01", 1, 10)).total, 0);
  const last = await ranking("year", "2025-06-01", 1, 10);
  assert.deepEqual(
    last.items.map((r) => [r.login, r.count]),
    [["cyd", 999]],
  );
});

test("winners of every past day, week and month", async () => {
  const days = await winners("day", 1, 3);
  assert.deepEqual(
    days.items.map((w) => [
      w.start,
      w.people.map((p) => p.login).join("+"),
      w.count,
    ]),
    [
      ["2026-04-01", "cyd", 30],
      ["2026-03-09", "ada", 1],
      ["2026-03-04", "ada+bob", 4],
    ],
  );
  assert.deepEqual([days.total, days.pages], [5, 2]);
  const weeks = await winners("week", 1, 10);
  assert.deepEqual(
    weeks.items.map((w) => [w.start, w.people[0].login]),
    [
      ["2026-03-30", "cyd"],
      ["2026-03-09", "ada"],
      ["2026-03-02", "bob"],
    ],
  );
  const march = await winners("day", 1, 31, span("month", "2026-03-01"));
  assert.equal(march.total, 4);
  assert.equal((await winners("month", 1, 10)).total, 2);
  assert.deepEqual(
    (
      await winners("week", 1, 10, { from: "2025-01-01", to: "2025-12-31" })
    ).items.map((w) => w.start),
    ["2025-12-29"],
  );
  assert.deepEqual(await raceRecord("ADA"), { daysWon: 3, monthsWon: 0 });
  assert.equal(await raceRecord("nobody"), null);
  assert.equal((await dayCommits("2026-03-03", [1, 2], 5)).get(2)?.length, 5);
});

test("badges show the best tier, when it was reached and what is next", () => {
  const days = Array.from({ length: 40 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
    count: i === 9 ? 0 : 20,
    level: 1,
  }));
  const badges = findBadges({
    login: "ada",
    year: 2026,
    days,
    stats: summarize(days),
    pulls: null,
    repos: null,
    race: { daysWon: 0, monthsWon: 0 },
    profile: {
      id: 1,
      login: "ada",
      name: "Ada",
      avatar: "",
      kind: "User",
      createdAt: "2020-06-01",
    },
  });
  const get = (id: string) => badges.find((badge) => badge.id === id)!;
  assert.deepEqual(
    [
      get("contributions").tier,
      get("contributions").earnedOn,
      get("contributions").next,
    ],
    [500, "2026-01-26", 1000],
  );
  assert.deepEqual(
    [get("streak").value, get("streak").tier, get("streak").earnedOn],
    [30, 30, "2026-02-09"],
  );
  assert.equal(get("years").value, 5);
  assert.equal(get("wins").tier, null);
  assert.equal(badges.at(-1)?.tier, null);
});
