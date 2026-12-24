import assert from "node:assert/strict";
import { test } from "node:test";
import { runningTotal, verdict } from "@/lib/compare/rounds";

test("the verdict counts rounds won, and ties count for nobody", () => {
  const round = (a: number, b: number) => ({ label: "x", a, b });
  assert.equal(
    verdict("ada", "bob", [round(2, 1), round(1, 3), round(5, 0), round(4, 4)]),
    "ada leads, 2 rounds to 1",
  );
  assert.equal(verdict("ada", "bob", [round(0, 1)]), "bob leads, 1 round to 0");
  assert.equal(
    verdict("ada", "bob", [round(1, 1)]),
    "All square, 0 rounds each",
  );
  assert.deepEqual(
    runningTotal([{ count: 2 }, { count: 0 }, { count: 3 }]),
    [2, 2, 5],
  );
});
