import { mkdirSync } from "node:fs";
import { createClient, type Client } from "@libsql/client";

/**
 * libSQL: a local SQLite file by default, or a hosted Turso database when DATABASE_URL is
 * set. The same client and SQL serve both.
 */
const SCHEMA = [
  `create table if not exists members (
    id integer primary key,           -- GitHub's user id, stable across renames
    login text not null,
    name text not null,
    joined_at integer not null,       -- when they signed in; 0 for people who were only looked up
    scope text,                       -- where to search for their commits
    scope_at integer not null default 0,
    synced_at integer,                -- last time new commits were fetched
    synced_from text,                 -- history is complete after this day; '' when all of it is
    claimed_at integer not null default 0
  )`,
  `create table if not exists commits (
    member_id integer not null references members(id) on delete cascade,
    sha text not null,
    day text not null,                -- the author's local date
    authored_at text not null,        -- ISO time with the author's UTC offset
    repo text not null,
    message text not null,
    url text not null,
    primary key (member_id, sha)
  )`,
  `create index if not exists commits_by_day on commits (day, member_id)`,
  // GitHub's contribution count per person per day. The leaderboard is worked out from this.
  `create table if not exists contributions (
    member_id integer not null references members(id) on delete cascade,
    day text not null,
    count integer not null,
    primary key (day, member_id)
  ) without rowid`,
  `create index if not exists contributions_by_member on contributions (member_id, day)`,
  // When each person's calendar was last read.
  `create table if not exists calendars (
    member_id integer primary key references members(id) on delete cascade,
    read_at integer not null
  )`,
  // Finished years that have been read. They can't change, so each is read once.
  `create table if not exists past_years (
    member_id integer not null references members(id) on delete cascade,
    year integer not null,
    primary key (member_id, year)
  ) without rowid`,
  // People who asked not to be listed. Looking them up doesn't add them back.
  `create table if not exists hidden (id integer primary key)`,
  // One row per open tab, for the live count and the globe. The id is random and the place is a
  // time zone; neither says who the visitor is.
  `create table if not exists visits (
    id text primary key,
    zone text not null,
    seen_at integer not null,
    watching integer                  -- whose recap is open
  )`,
  `create index if not exists visits_by_time on visits (seen_at)`,
  // Which recaps were opened, for the list of latest ones.
  `create table if not exists views (
    member_id integer primary key references members(id) on delete cascade,
    at integer not null
  )`,
  // An earlier version ranked by commits and kept their daily totals here.
  `drop table if exists daily`,
  `create table if not exists sessions (
    token_hash text primary key,
    member_id integer not null references members(id) on delete cascade,
    expires_at integer not null
  )`,
];

const globals = globalThis as { recapDb?: { schema: string; client: Promise<Client> } };

async function open(): Promise<Client> {
  const url = process.env.DATABASE_URL || "file:data/recap.db";
  if (!process.env.DATABASE_URL) {
    if (process.env.VERCEL) {
      throw new Error("Set DATABASE_URL to a hosted libSQL database. This host has no lasting disk.");
    }
    mkdirSync("data", { recursive: true });
  }
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
  if (url.startsWith("file:")) await client.execute("pragma journal_mode = wal");
  await client.batch(SCHEMA, "write");
  return client;
}

export function db(): Promise<Client> {
  // Kept on globalThis so development reloads reuse one connection, and reopened when the
  // tables above change, so an edit takes effect without a restart. A failure isn't kept.
  const schema = SCHEMA.join();
  if (globals.recapDb?.schema !== schema) {
    const client = open().catch((error) => {
      globals.recapDb = undefined;
      throw error;
    });
    globals.recapDb = { schema, client };
  }
  return globals.recapDb.client;
}
