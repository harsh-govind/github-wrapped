import assert from "node:assert/strict";
import { test } from "node:test";
import { addMonths, daysInMonth, isDay, isMonth, isOver } from "./dates.ts";
import { leaders, places, standings, winners, type RaceDay } from "./race.ts";

const racers = [1, 2, 3].map((id) => ({ id, login: `r${id}`, name: `R${id}` }));
const day = (date: string, counts: Record<number, number>, over = true): RaceDay => ({ date, over, counts });

test("the most commits wins, and ties are shared", () => {
  assert.deepEqual(winners({ 1: 3, 2: 7 }), [2]);
  assert.deepEqual(winners({ 1: 7, 2: 7, 3: 1 }), [1, 2]);
  assert.deepEqual(winners({}), []);
});

test("places include people without commits and share ranks", () => {
  assert.deepEqual(places({ 2: 4, 3: 4 }, racers).map((p) => [p.id, p.rank]), [[2, 1], [3, 1], [1, 3]]);
});

test("standings rank by days won, then commits; unfinished days award nothing", () => {
  const table = standings(
    [day("2026-12-01", { 1: 1 }), day("2026-12-02", { 1: 2, 2: 1 }), day("2026-12-03", { 2: 50 }), day("2026-12-04", { 3: 99 }, false)],
    racers,
  );
  assert.deepEqual(table.map((r) => [r.id, r.wins, r.commits]), [[1, 2, 3], [2, 1, 51], [3, 0, 99]]);
  assert.deepEqual(leaders(table), [1]);
  assert.deepEqual(leaders(standings([], racers)), []);
});

test("dates", () => {
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2026-01", -1), "2025-12");
  assert.equal(daysInMonth("2028-02"), 29);
  assert.ok(isDay("2026-12-31") && !isDay("2026-02-30") && !isDay("2026-13-01") && !isMonth("2026-00"));
  assert.equal(isOver("2026-12-24", Date.parse("2026-12-25T11:59:00Z")), false);
  assert.equal(isOver("2026-12-24", Date.parse("2026-12-25T12:00:00Z")), true);
});
