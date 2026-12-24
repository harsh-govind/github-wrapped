import assert from "node:assert/strict";
import { test } from "node:test";
import { edit } from "@/lib/video/edit";
import type { Scene } from "@/types";
import { BAR, FPS } from "@/constants";

test("every cut lands on a bar, with no gaps", () => {
  const scene = (id: string) =>
    ({ id, big: 1, line: "", camera: "wide", lit: [], shape: "days" }) as Scene;
  const { scenes, cuts, seconds } = edit(
    [
      "open",
      "total",
      "quiet",
      "streak",
      "burst",
      "weekday",
      "badges",
      "grid",
    ].map(scene),
  );
  assert.ok(!scenes.some(({ id }) => id === "quiet"));
  assert.equal(cuts.length, scenes.length + 1);
  cuts.forEach((cut, i) => {
    assert.equal(cut.start % BAR, 0);
    assert.equal(cut.start, i ? cuts[i - 1].end : 0);
  });
  assert.equal(cuts.at(-1)!.end, seconds);
  assert.equal(Number.isInteger(seconds * FPS), true);
});
