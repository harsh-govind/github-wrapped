/** Scoring. The most commits wins the day; a tie is shared. Most days won leads the month. */

export type Racer = { id: number; login: string; name: string };
export type RaceDay = {
  date: string;
  /** False while the day is still running somewhere in the world. */
  over: boolean;
  /** Commits by member id. People without commits are left out. */
  counts: Record<number, number>;
};
export type Place = { id: number; count: number; rank: number };
export type Standing = { id: number; wins: number; commits: number; activeDays: number; rank: number };

/** Everyone in finishing order. Equal counts share a rank. */
export function places(counts: Record<number, number>, racers: Racer[]): Place[] {
  const sorted = racers
    .map(({ id }) => ({ id, count: counts[id] ?? 0 }))
    .sort((a, b) => b.count - a.count || a.id - b.id);
  return sorted.map((place) => ({
    ...place,
    rank: sorted.findIndex((other) => other.count === place.count) + 1,
  }));
}

export function winners(counts: Record<number, number>): number[] {
  const best = Math.max(0, ...Object.values(counts));
  return best === 0 ? [] : Object.keys(counts).map(Number).filter((id) => counts[id] === best);
}

/** Only finished days award a win. Commits count straight away. */
export function standings(days: RaceDay[], racers: Racer[]): Standing[] {
  const table = new Map(racers.map(({ id }) => [id, { id, wins: 0, commits: 0, activeDays: 0 }]));
  for (const day of days) {
    for (const [id, count] of Object.entries(day.counts)) {
      const row = table.get(Number(id));
      if (row && count > 0) {
        row.commits += count;
        row.activeDays++;
      }
    }
    if (day.over) for (const id of winners(day.counts)) table.get(id)!.wins++;
  }
  const sorted = [...table.values()].sort((a, b) => b.wins - a.wins || b.commits - a.commits || a.id - b.id);
  return sorted.map((row) => ({
    ...row,
    rank: sorted.findIndex((o) => o.wins === row.wins && o.commits === row.commits) + 1,
  }));
}

/** Whoever leads the standings, or nobody before the first win. */
export const leaders = (table: Standing[]) =>
  table.filter((row) => row.rank === 1 && row.wins > 0).map((row) => row.id);
