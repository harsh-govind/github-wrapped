import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, test } from "node:test";

process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "recap-")), "test.db")}`;
const { db } = await import("./db.ts");
const { covers, isLoading, syncAll } = await import("./sync.ts");
const { addDays, dayOf } = await import("./dates.ts");

type Commit = { sha: string; at: string };
let remote: Commit[] = [];
let failAfter = Infinity; // commit searches allowed before a rate limit
let searches = 0;

/** A stand-in for GitHub's search: filters by UTC day, sorts, and serves pages of 100. */
globalThis.fetch = (async (input: string) => {
  const url = new URL(input);
  if (url.pathname.endsWith("/contributions")) {
    return new Response(`<td data-date="2026-01-05" id="d1" data-level="2"></td><td data-date="2026-01-06" id="d2" data-level="0"></td>
      <tool-tip for="d1">1,204 contributions on January 5th.</tool-tip><tool-tip for="d2">No contributions on January 6th.</tool-tip>`);
  }
  if (url.pathname.endsWith("/orgs")) return Response.json([{ login: "acme" }]);
  if (url.pathname === "/search/issues") return Response.json({ total_count: 0, items: [] });
  if (++searches > failAfter) return new Response("", { status: 403, headers: { "retry-after": "0.001" } });
  const q = url.searchParams.get("q")!;
  assert.match(q, /user:ada org:acme/);
  const [, op, bound] = q.match(/author-date:(<=|>=)(\S+)/)!;
  const matches = remote
    .filter((c) => (op === "<=" ? dayOf(Date.parse(c.at)) <= bound : dayOf(Date.parse(c.at)) >= bound))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  if (url.searchParams.get("order") === "desc") matches.reverse();
  const page = Number(url.searchParams.get("page"));
  return Response.json({
    total_count: matches.length,
    items: matches.slice((page - 1) * 100, page * 100).map((c) => ({
      sha: c.sha, html_url: "https://github.com/x",
      commit: { message: "One\nTwo", author: { date: c.at } }, repository: { full_name: "ada/engine" },
    })),
  });
}) as typeof fetch;

const today = dayOf(Date.now());
const rows = async () =>
  (await (await db()).execute("select sha, day from commits order by sha")).rows.map((r) => `${r.sha} ${r.day}`);
const member = async () => (await (await db()).execute("select * from members")).rows[0];

beforeEach(async () => {
  remote = []; failAfter = Infinity; searches = 0;
  await (await db()).batch([
    "delete from commits", "delete from contributions", "delete from calendars", "delete from members",
    "insert into members (id, login, name, joined_at) values (1, 'ada', 'Ada', 0)",
  ], "write");
});

test("stores commits under the author's local day", async () => {
  remote = [{ sha: "a", at: `${addDays(today, -3)}T23:30:00.000-08:00` }, { sha: "b", at: `${addDays(today, -3)}T01:00:00.000+05:30` }];
  await syncAll(addDays(today, -10));
  assert.deepEqual(await rows(), [`a ${addDays(today, -3)}`, `b ${addDays(today, -3)}`]);
  assert.equal((await member()).synced_from, "");
  assert.equal(await isLoading(1), false);
});

test("reads days with more commits than one page", async () => {
  remote = Array.from({ length: 350 }, (_, i) => ({ sha: `c${i}`, at: new Date(Date.parse(`${addDays(today, -2)}T10:00:00Z`) + i * 1000).toISOString() }));
  await syncAll(addDays(today, -20));
  assert.equal((await rows()).length, 350);
});

test("a rate limit pauses the walk and the next visit resumes it", async () => {
  remote = Array.from({ length: 500 }, (_, i) => ({ sha: `c${i}`, at: `${addDays(today, -i)}T12:00:00Z` }));
  failAfter = 2;
  await syncAll(addDays(today, -450));
  const partial = (await rows()).length;
  assert.ok(partial > 100 && partial < 250, String(partial));
  assert.equal(covers((await member()).synced_from as string, addDays(today, -450)), false);
  failAfter = Infinity;
  await new Promise((r) => setTimeout(r, 10));
  await syncAll(addDays(today, -450));
  assert.ok((await rows()).length >= 450);
});

test("picks up new commits and drops ones that were force-pushed away", async () => {
  remote = [{ sha: "old", at: `${addDays(today, -40)}T12:00:00Z` }, { sha: "before-amend", at: `${today}T00:00:01Z` }];
  await syncAll(addDays(today, -60));
  await (await db()).execute("update members set synced_at = synced_at - 3600000");
  remote = [remote[0], { sha: "after-amend", at: `${today}T00:00:01Z` }];
  await syncAll(addDays(today, -60));
  assert.deepEqual((await rows()).map((r) => r.split(" ")[0]), ["after-amend", "old"]);
});

test("contributions come from the calendar, whatever the commits say", async () => {
  assert.equal(await isLoading(1), true);
  remote = [{ sha: "a", at: `${addDays(today, -3)}T12:00:00Z` }];
  await syncAll(addDays(today, -10));
  const { rows: counts } = await (await db()).execute("select day, count from contributions");
  assert.deepEqual(counts.map((r) => [r.day, r.count]), [["2026-01-05", 1204]]);
  assert.equal(await isLoading(1), false);
});
