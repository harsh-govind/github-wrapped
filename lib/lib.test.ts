import assert from "node:assert/strict";
import { test } from "node:test";
import type { Day } from "./github.ts";
import { findMilestones, summarize } from "./milestones.ts";
import { parseUsername } from "./username.ts";

/** A run of consecutive days starting on January 1st. */
const days = (year: number, counts: number[]): Day[] =>
  counts.map((count, i) => ({
    date: new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10),
    count,
    level: 0,
  }));

const milestones = (list: Day[], extra = {}) =>
  findMilestones({
    login: "ada", year: 2025, days: list, previousTotal: null,
    profile: null, repos: null, pulls: null, commits: null, ...extra,
  });
const byId = (list: ReturnType<typeof milestones>, id: string) => list.find((m) => m.id === id);

test("parses the ways people write a GitHub address", () => {
  for (const input of [
    "https://github.com/ada", "http://www.github.com/ada/", "github.com/ada?tab=repositories",
    "https://github.com/ada/engine", " @ada ", "ada",
  ]) assert.equal(parseUsername(input), "ada", input);
  for (const input of ["", "https://gitlab.com/ada", "github.com", "https://github.com/orgs/x", "a--b", "../etc"])
    assert.equal(parseUsername(input), null, input);
});

test("summarizes streaks, weeks and the busiest day", () => {
  const stats = summarize(days(2025, [1, 2, 0, 3, 4, 5, 0, 9]));
  assert.equal(stats.total, 24);
  assert.equal(stats.activeDays, 6);
  assert.deepEqual(stats.streak, { from: "2025-01-04", to: "2025-01-06", days: 3 });
  assert.equal(stats.busiestDay?.date, "2025-01-08");
  assert.deepEqual(stats.weeks.map((w) => w.count), [15, 9]);
});

test("an empty year has no milestones", () => {
  assert.deepEqual(milestones(days(2025, new Array(365).fill(0))), []);
});

test("one busy day only marks the highest count it passed", () => {
  const list = milestones(days(2025, [50, 1200]));
  assert.equal(byId(list, "contributions-1000")?.date, "2025-01-02");
  assert.equal(byId(list, "contributions-100"), undefined);
});

test("marks the day last year's total was passed, not merely equalled", () => {
  const list = milestones(days(2025, [10, 10, 1]), { previousTotal: 20 });
  assert.equal(byId(list, "passed-last-year")?.date, "2025-01-03");
});

test("notices a break of two weeks or more", () => {
  const gap = (n: number) => milestones(days(2025, [1, ...new Array(n).fill(0), 1]));
  assert.equal(byId(gap(13), "back-from-break"), undefined);
  assert.equal(byId(gap(14), "back-from-break")?.title, "Back after 14 days away");
});

test("anniversaries handle leap days and dates that have not happened yet", () => {
  const profile = { login: "ada", name: "Ada", avatar: "", kind: "User", createdAt: "2020-02-29" };
  assert.equal(byId(milestones(days(2025, new Array(90).fill(1)), { profile }), "anniversary")?.date, "2025-02-28");
  assert.equal(byId(milestones(days(2025, new Array(20).fill(1)), { profile }), "anniversary"), undefined);
});
