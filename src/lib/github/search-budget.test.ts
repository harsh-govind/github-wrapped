import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { MINUTE_MS } from "@/constants";
import {
  blockSearches,
  searchBudgets,
  takeSearch,
} from "@/lib/github/search-budget";

beforeEach(() => searchBudgets.clear());

test("background reads stop early and leave room for pages", async () => {
  for (let i = 0; i < 2; i++) {
    assert.equal(await takeSearch("a", 2, true), null);
  }
  const retryAt = await takeSearch("a", 2, true);
  assert.ok(retryAt && retryAt > Date.now() + MINUTE_MS - 1000);
  assert.equal(await takeSearch("a", 3, false), null);
  assert.ok(await takeSearch("a", 3, false));
  assert.equal(await takeSearch("b", 2, true), null);
});

test("a page waits for a slot that is about to free up", async () => {
  searchBudgets.set("a", {
    sent: [Date.now() - MINUTE_MS + 50],
    blockedUntil: 0,
  });
  assert.equal(await takeSearch("a", 1, false), null);
});

test("nothing is sent while GitHub says to wait", async () => {
  const until = Date.now() + MINUTE_MS;
  blockSearches("a", until);
  assert.equal(await takeSearch("a", 30, false), until);
  assert.equal(await takeSearch("a", 20, true), until);
});
