import { PERSONAS } from "@/constants";
import { languageRows } from "@/lib/recap/scenes";
import { outsideRepos } from "@/lib/github/client";
import { number, plural } from "@/lib/utils/dates";
import type { Persona, PersonaId, Year } from "@/types";

const share = (part: number, whole: number) => (whole ? part / whole : 0);
const percent = (value: number) => `${Math.round(value * 100)}%`;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export function findPersona(data: Year): Persona {
  const { stats, days, commits, pulls, repos, profile } = data;
  const hours = commits?.byHour ?? [];
  const allHours = sum(hours);
  const late = share(sum([...hours.slice(22), ...hours.slice(0, 5)]), allHours);
  const early = share(sum(hours.slice(5, 9)), allHours);
  const weekend = share(sum(stats.byWeekday.slice(5)), stats.total);
  const active = share(stats.activeDays, stats.daysSoFar);
  const streak = stats.streak?.days ?? 0;
  const best = days.map(({ count }) => count).sort((a, b) => b - a);
  const burst = share(sum(best.slice(0, 10)), stats.total);
  const helped = outsideRepos(
    profile.login,
    pulls?.earliest.map(({ repo }) => repo) ?? [],
    100,
  ).length;
  const languages = languageRows(commits, repos).length;

  const candidates: [PersonaId, number, string][] = [
    ["marathoner", streak / 60, `${plural(streak, "day")} without a gap`],
    ["clockwork", active / 0.8, `Active on ${percent(active)} of all days`],
    ["owl", late / 0.35, `${percent(late)} of commits between 10pm and 5am`],
    ["lark", early / 0.3, `${percent(early)} of commits between 5am and 9am`],
    ["weekender", weekend / 0.32, `${percent(weekend)} of it on weekends`],
    [
      "neighbour",
      helped / 8,
      `Pull requests to ${plural(helped, "project")} of other people`,
    ],
    ["polyglot", languages / 7, `${plural(languages, "language")} this year`],
    [
      "sprinter",
      stats.activeDays >= 20 ? burst / 0.45 : 0,
      `${percent(burst)} of the year in ten days`,
    ],
  ];
  const [id, score, reason] = candidates.reduce((top, next) =>
    next[1] > top[1] ? next : top,
  );
  if (stats.total < 50) {
    return {
      ...PERSONAS.spark,
      reason: `${plural(stats.total, "contribution")} so far`,
    };
  }
  if (score < 1) {
    return {
      ...PERSONAS.builder,
      reason: `${number(stats.total)} contributions over ${plural(stats.activeDays, "day")}`,
    };
  }
  return { ...PERSONAS[id], reason };
}
