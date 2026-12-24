import { outsideRepos } from "@/lib/github/client";
import type { Badge, BadgeInput, Day } from "@/types";

function reached(
  days: Day[],
  goal: number,
  measure: (before: number, day: Day) => number,
): string | null {
  let value = 0;
  for (const day of days) {
    value = measure(value, day);
    if (value >= goal) return day.date;
  }
  return null;
}

export function findBadges({
  login,
  year,
  days,
  stats,
  profile,
  pulls,
  repos,
  race,
}: BadgeInput): Badge[] {
  const badges: Badge[] = [];
  const add = (
    id: string,
    unit: string,
    value: number,
    tiers: number[],
    when?: (tier: number) => string | null,
  ) => {
    const level = tiers.filter((tier) => value >= tier).length;
    const tier = level ? tiers[level - 1] : null;
    badges.push({
      id,
      unit,
      value,
      tier,
      level,
      next: tiers[level] ?? null,
      earnedOn: tier && when ? when(tier) : null,
    });
  };

  add(
    "contributions",
    "contributions",
    stats.total,
    [100, 500, 1_000, 2_500, 5_000, 10_000, 25_000],
    (tier) => reached(days, tier, (sum, day) => sum + day.count),
  );
  add(
    "streak",
    "day streak",
    stats.streak?.days ?? 0,
    [7, 14, 30, 50, 100, 200, 365],
    (tier) => reached(days, tier, (run, day) => (day.count ? run + 1 : 0)),
  );
  add(
    "active",
    "active days",
    stats.activeDays,
    [50, 100, 200, 300, 365],
    (tier) => reached(days, tier, (sum, day) => sum + (day.count ? 1 : 0)),
  );
  add(
    "burst",
    "in one day",
    stats.busiestDay?.count ?? 0,
    [10, 25, 50, 100, 250],
    (tier) => reached(days, tier, (_, day) => day.count),
  );
  if (pulls) {
    add(
      "merged",
      "pull requests merged",
      pulls.merged,
      [1, 10, 50, 100, 250, 500],
    );
    add(
      "outside",
      "projects helped",
      outsideRepos(
        login,
        pulls.earliest.map((pull) => pull.repo),
        100,
      ).length,
      [1, 3, 5, 10, 25],
    );
  }
  if (repos) {
    const made = repos.filter(
      (repo) => !repo.fork && repo.createdAt.startsWith(`${year}-`),
    ).length;
    add("repos", "new repositories", made, [1, 5, 10, 25]);
  }
  if (profile.createdAt) {
    const joined = Number(profile.createdAt.slice(0, 4));
    const had =
      days.length > 0 &&
      days[days.length - 1].date.slice(5) >= profile.createdAt.slice(5);
    add(
      "years",
      "years on GitHub",
      Math.max(0, year - joined - (had ? 0 : 1)),
      [1, 3, 5, 10, 15],
    );
  }
  if (race) {
    add("wins", "days won", race.daysWon, [1, 7, 30, 100]);
    add("months", "months won", race.monthsWon, [1, 3, 6, 12]);
  }
  return badges.sort(
    (a, b) => Number(b.tier !== null) - Number(a.tier !== null),
  );
}
