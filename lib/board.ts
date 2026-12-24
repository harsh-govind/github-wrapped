import "server-only";
import { cache } from "react";
import { addDays, addMonths, dayOf, daysInMonth, isOver } from "./dates";
import { db } from "./db";
import { leaders, standings, type RaceDay, type Racer } from "./race";
import { covers, isStale } from "./sync";

export type Board = {
  month: string;
  racers: Racer[];
  days: RaceDay[];
  /** Members whose commits for this month are still being fetched. */
  loading: number[];
  stale: boolean;
  /** Finished months of the same year, newest first. */
  champions: { month: string; ids: number[]; wins: number }[];
};

export const thisMonth = () => dayOf(Date.now()).slice(0, 7);

/** Deduplicated per request, so the hero and the track share one read. */
export const getBoard = cache(async (month: string): Promise<Board> => {
  const client = await db();
  const now = Date.now();
  const first = `${month}-01`;
  const year = month.slice(0, 4);
  const [members, counts, stale] = await Promise.all([
    client.execute("select id, login, name, synced_from from members order by joined_at"),
    client.execute({
      sql: "select member_id, day, count(*) as total from commits where day between ? and ? group by member_id, day",
      args: [`${year}-01-01`, `${year}-12-31`],
    }),
    isStale(first),
  ]);
  const racers = members.rows.map((row) => ({
    id: Number(row.id), login: String(row.login), name: String(row.name),
  }));

  const byDay = new Map<string, Record<number, number>>();
  for (const row of counts.rows) {
    const day = String(row.day);
    if (!byDay.has(day)) byDay.set(day, {});
    byDay.get(day)![Number(row.member_id)] = Number(row.total);
  }
  // Tomorrow has already started for people east of UTC, so allow it once it has commits.
  const today = dayOf(now);
  const monthDays = (of: string): RaceDay[] =>
    Array.from({ length: daysInMonth(of) }, (_, i) => `${of}-${String(i + 1).padStart(2, "0")}`)
      .filter((date) => date <= today || (date === addDays(today, 1) && byDay.has(date)))
      .map((date) => ({ date, over: isOver(date, now), counts: byDay.get(date) ?? {} }));

  const champions: Board["champions"] = [];
  for (let past = `${year}-12`; past >= `${year}-01`; past = addMonths(past, -1)) {
    const last = `${past}-${daysInMonth(past)}`;
    if (!isOver(last, now)) continue;
    // A month only has a champion once everyone's commits for it are in.
    if (members.rows.some((row) => !covers(row.synced_from as string | null, `${past}-01`))) continue;
    const table = standings(monthDays(past), racers);
    const ids = leaders(table);
    if (ids.length) champions.push({ month: past, ids, wins: table[0].wins });
  }

  return {
    month,
    racers,
    days: monthDays(month),
    loading: members.rows.filter((row) => !covers(row.synced_from as string | null, first)).map((row) => Number(row.id)),
    stale,
    champions,
  };
});

export type DayCommit = { sha: string; time: string; repo: string; message: string; url: string };

export async function readDay(date: string): Promise<Map<number, DayCommit[]>> {
  const { rows } = await (await db()).execute({
    sql: "select member_id, sha, authored_at, repo, message, url from commits where day = ? order by authored_at desc",
    args: [date],
  });
  const byMember = new Map<number, DayCommit[]>();
  for (const row of rows) {
    const id = Number(row.member_id);
    if (!byMember.has(id)) byMember.set(id, []);
    byMember.get(id)!.push({
      sha: String(row.sha), time: String(row.authored_at).slice(11, 16), repo: String(row.repo),
      message: String(row.message), url: String(row.url),
    });
  }
  return byMember;
}
