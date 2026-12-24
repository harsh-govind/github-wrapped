import { db } from "./db.ts";
import type { Person } from "./ranking.ts";
import { placeOf, type Place } from "./zones.ts";

/**
 * Who is here right now. Each open tab checks in every 20 seconds with a random id and its time
 * zone, and gets back the state of the whole site.
 */

export type LivePlace = Place & { now: number; week: number };
export type Live = {
  here: number;
  watching: number;
  week: number;
  /** One per time zone, busiest first. */
  places: LivePlace[];
  latest: (Pick<Person, "id" | "login"> & { secondsAgo: number })[];
  people: number;
};

const HERE_FOR = 50_000;
const WEEK = 7 * 86_400_000;

export async function checkIn({ id, zone, login }: { id: string; zone: string; login: string | null }): Promise<void> {
  const client = await db();
  const now = Date.now();
  // Only people already on the leaderboard count, so nobody can put a made-up name in the list.
  const { rows } = login
    ? await client.execute({ sql: "select id from members where lower(login) = lower(?)", args: [login] })
    : { rows: [] };
  const watching = rows.length ? Number(rows[0].id) : null;
  await client.batch([
    ...(watching === null ? [] : [{
      sql: `insert into views (member_id, at) select ?1, ?2
            where not exists (select 1 from visits where id = ?3 and watching = ?1)
            on conflict (member_id) do update set at = excluded.at`,
      args: [watching, now, id],
    }]),
    {
      sql: `insert into visits (id, zone, seen_at, watching) values (?, ?, ?, ?)
            on conflict (id) do update set seen_at = excluded.seen_at, watching = excluded.watching`,
      args: [id, placeOf(zone) ? zone : "", now, watching],
    },
  ], "write");
}

export async function readLive(now = Date.now()): Promise<Live> {
  const client = await db();
  const [visits, latest, people] = await client.batch([
    {
      sql: `select zone, count(*) as week, sum(seen_at > ?1) as now, sum(seen_at > ?1 and watching is not null) as watching
            from visits where seen_at > ?2 group by zone`,
      args: [now - HERE_FOR, now - WEEK],
    },
    "select m.id, m.login, v.at from views v join members m on m.id = v.member_id order by v.at desc limit 8",
    "select count(*) as n from members",
    { sql: "delete from visits where seen_at < ?", args: [now - WEEK] },
  ], "write");

  const live: Live = { here: 0, watching: 0, week: 0, places: [], latest: [], people: Number(people.rows[0].n) };
  const places = new Map<string, LivePlace>();
  for (const row of visits.rows) {
    const [here, week] = [Number(row.now), Number(row.week)];
    live.here += here;
    live.week += week;
    live.watching += Number(row.watching);
    const place = placeOf(String(row.zone));
    if (!place) continue;
    const key = `${place.lat} ${place.lon}`; // an old and a new name for one zone are the same place
    const known = places.get(key) ?? { ...place, now: 0, week: 0 };
    places.set(key, { ...known, now: known.now + here, week: known.week + week });
  }
  live.places = [...places.values()].sort((a, b) => b.week - a.week);
  live.latest = latest.rows.map((row) => ({
    id: Number(row.id), login: String(row.login), secondsAgo: Math.max(0, Math.round((now - Number(row.at)) / 1000)),
  }));
  return live;
}
