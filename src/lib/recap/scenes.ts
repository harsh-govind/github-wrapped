import { dayOfYear, longDate, longMonth, number } from "@/lib/utils/dates";
import type { Commits, ExtraRow, Repo, Scene, SceneInput } from "@/types";
import { BADGE_FAMILIES, BADGE_LABELS, WEEKDAY_NAMES } from "@/constants";

export const top = (rows: ExtraRow[], limit: number) =>
  rows
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);

export function languageRows(
  commits: Commits | null,
  repos: Repo[] | null,
): ExtraRow[] {
  const languages = new Map(
    repos?.map((repo) => [repo.fullName, repo.language]),
  );
  const totals = new Map<string, number>();
  for (const { repo, commits: count } of commits?.byRepo ?? []) {
    const language = languages.get(repo);
    if (language) totals.set(language, (totals.get(language) ?? 0) + count);
  }
  return [...totals].map(([label, value]) => ({ label, value }));
}

const clock = (hour: number) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

export function findScenes({
  profile,
  year,
  days,
  stats,
  commits,
  pulls,
  repos,
  badges,
}: SceneInput): Scene[] {
  const end = days.length - 1;
  const all: [number, number][] = [[0, end]];
  const scenes: Scene[] = [
    {
      id: "open",
      big: profile.name.length <= 22 ? profile.name : profile.login,
      line: `${year} on GitHub`,
      camera: "rise",
      lit: [],
      shape: "days",
    },
  ];
  if (!stats.total) {
    scenes.push({
      id: "quiet",
      big: "A quiet year",
      line: "No public contributions yet",
      camera: "wide",
      lit: [],
      shape: "days",
    });
    return scenes;
  }

  scenes.push({
    id: "total",
    big: stats.total,
    line: "contributions",
    camera: "wide",
    lit: all,
    shape: "days",
  });

  const block = (index: number, size: number): [number, number][] => {
    const share = days.length / size;
    return [
      [
        Math.ceil(index * share),
        Math.min(end, Math.ceil((index + 1) * share) - 1),
      ],
    ];
  };
  const active: [number, number][] = [];
  days.forEach((day, i) => {
    if (!day.count) return;
    const last = active.at(-1);
    if (last && last[1] === i - 1) last[1] = i;
    else active.push([i, i]);
  });
  const average = Math.round(stats.total / stats.activeDays);
  scenes.push({
    id: "active",
    big: stats.activeDays,
    line: `active days, with ${number(average)} contributions on a typical one`,
    camera: "high",
    lit: active,
    shape: "days",
  });

  if (stats.streak && stats.streak.days >= 3) {
    const { from, to, days: length } = stats.streak;
    scenes.push({
      id: "streak",
      big: length,
      line: `days in a row, ${longDate(from)} to ${longDate(to)}`,
      camera: "track",
      lit: [[dayOfYear(from), dayOfYear(to)]],
      shape: "days",
    });
  }
  if (stats.busiestDay && stats.busiestDay.count > 1) {
    const at = dayOfYear(stats.busiestDay.date);
    scenes.push({
      id: "burst",
      big: stats.busiestDay.count,
      line: `in a single day, ${longDate(stats.busiestDay.date)}`,
      camera: "macro",
      lit: [[at, at]],
      shape: "days",
      extra: {
        kind: "rows",
        rows: top(
          days.map(({ date, count }) => ({
            label: longDate(date),
            value: count,
          })),
          5,
        ),
      },
    });
  }
  const { month, count } = stats.busiestMonth;
  const first = days.findIndex(
    (day) => Number(day.date.slice(5, 7)) === month + 1,
  );
  const last = days.findLastIndex(
    (day) => Number(day.date.slice(5, 7)) === month + 1,
  );
  scenes.push({
    id: "month",
    big: longMonth(days[first].date),
    line: `was the busiest month, with ${number(count)}`,
    camera: "near",
    lit: [[first, last]],
    shape: "days",
  });

  const weekday = stats.byWeekday.indexOf(Math.max(...stats.byWeekday));
  scenes.push({
    id: "weekday",
    big: `${WEEKDAY_NAMES[weekday]}s`,
    line: `are the most active, with ${number(stats.byWeekday[weekday])} contributions`,
    camera: "front",
    lit: block(weekday, 7),
    shape: "groups",
    groups: stats.byWeekday,
  });
  if (commits?.byHour && commits.sampled >= 20) {
    const hour = commits.byHour.indexOf(Math.max(...commits.byHour));
    scenes.push({
      id: "hour",
      big: clock(hour),
      line: "is when most commits land",
      camera: "front",
      lit: block(hour, 24),
      shape: "groups",
      groups: commits.byHour,
    });
  }
  const projects = top(
    (commits?.byRepo ?? []).map(({ repo, commits: value }) => ({
      label: repo.split("/")[1],
      value,
    })),
    5,
  );
  if (projects.length > 1) {
    scenes.push({
      id: "projects",
      big: projects[0].label,
      line: `got the most commits, ${number(projects[0].value)} in public`,
      camera: "high",
      lit: [],
      shape: "days",
      extra: { kind: "rows", rows: projects },
    });
  }
  const languages = top(languageRows(commits, repos), 5);
  if (languages.length > 0) {
    scenes.push({
      id: "languages",
      big: languages[0].label,
      line: "was the language of the year",
      camera: "wide",
      lit: [],
      shape: "days",
      extra:
        languages.length > 1 ? { kind: "rows", rows: languages } : undefined,
    });
  }
  if (pulls && pulls.merged > 0) {
    scenes.push({
      id: "pulls",
      big: pulls.merged,
      line: `${pulls.merged === 1 ? "pull request" : "pull requests"} merged, from ${number(pulls.total)} opened`,
      camera: "track",
      lit: all,
      shape: "days",
    });
  }
  const earned = badges.filter((badge) => badge.tier !== null);
  if (earned.length > 0) {
    scenes.push({
      id: "badges",
      big: earned.length,
      line: earned.length === 1 ? "badge earned" : "badges earned",
      camera: "high",
      lit: [],
      shape: "days",
      extra: {
        kind: "badges",
        badges: earned.map(({ id, level, tier }) => ({
          id,
          family: BADGE_FAMILIES.indexOf(id),
          level,
          value: tier!,
          unit: BADGE_LABELS[id],
        })),
      },
    });
  }
  scenes.push({
    id: "grid",
    big: `That was ${year}`,
    line: "one square for every day",
    camera: "flat",
    shape: "grid",
    lit: all,
  });
  return scenes;
}
