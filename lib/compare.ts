import type { Badge } from "./badges.ts";
import type { Year } from "./year.ts";

export type Round = { label: string; a: number; b: number };
type Side = { data: Year; badges: Badge[] };

/** What two people are compared on. A round is left out when GitHub didn't give us both sides. */
export function findRounds(a: Side, b: Side): Round[] {
  const measures: [string, (side: Side) => number | null | undefined][] = [
    ["Contributions", ({ data }) => data.stats.total],
    ["Active days", ({ data }) => data.stats.activeDays],
    ["Longest streak", ({ data }) => data.stats.streak?.days ?? 0],
    ["Best day", ({ data }) => data.stats.busiestDay?.count ?? 0],
    ["Public commits", ({ data }) => data.commits?.total],
    ["Pull requests merged", ({ data }) => data.pulls?.merged],
    ["Stars on own projects", ({ data }) => data.repos?.filter((repo) => !repo.fork).reduce((sum, repo) => sum + repo.stars, 0)],
    ["Badges", ({ badges }) => badges.filter((badge) => badge.tier !== null).length],
  ];
  return measures.flatMap(([label, measure]) => {
    const [left, right] = [measure(a), measure(b)];
    return left == null || right == null ? [] : [{ label, a: left, b: right }];
  });
}

export function tally(rounds: Round[]): { a: number; b: number } {
  return { a: rounds.filter(({ a, b }) => a > b).length, b: rounds.filter(({ a, b }) => b > a).length };
}

/** "ada leads, 5 rounds to 3" */
export function verdict(a: string, b: string, rounds: Round[]): string {
  const won = tally(rounds);
  if (won.a === won.b) return `All square, ${won.a} ${won.a === 1 ? "round" : "rounds"} each`;
  const [leader, most, least] = won.a > won.b ? [a, won.a, won.b] : [b, won.b, won.a];
  return `${leader} leads, ${most} ${most === 1 ? "round" : "rounds"} to ${least}`;
}

/** Contributions so far, day by day. */
export function runningTotal(days: { count: number }[]): number[] {
  let sum = 0;
  return days.map(({ count }) => (sum += count));
}
