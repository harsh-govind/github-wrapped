import type { Day, Commits, Profile } from "./github.ts";
import type { Stats } from "./milestones.ts";
import { dayOfYear, longDate, longMonth, number } from "./dates.ts";

/** One shot of the recap film: a single fact, and what the camera and the lines do for it. */
export type Scene = {
  id: string;
  /** The big words. A number counts up to itself. */
  big: string | number;
  line: string;
  camera: "rise" | "wide" | "high" | "track" | "macro" | "near" | "front" | "flat";
  /** Which days light up, as inclusive index pairs. */
  lit: [number, number][];
  shape: "days" | "hours" | "grid";
};

type Input = { profile: Profile; year: number; days: Day[]; stats: Stats; commits: Commits | null };

const clock = (hour: number) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

export function findScenes({ profile, year, days, stats, commits }: Input): Scene[] {
  const end = days.length - 1;
  const all: [number, number][] = [[0, end]];
  const scenes: Scene[] = [
    { id: "open", big: profile.name.length <= 22 ? profile.name : profile.login, line: `${year} on GitHub`, camera: "rise", lit: [], shape: "days" },
  ];
  if (!stats.total) {
    scenes.push({ id: "quiet", big: "A quiet year", line: "No public contributions yet", camera: "wide", lit: [], shape: "days" });
    return scenes;
  }

  scenes.push({ id: "total", big: stats.total, line: "contributions", camera: "wide", lit: all, shape: "days" });

  const active: [number, number][] = [];
  days.forEach((day, i) => {
    if (!day.count) return;
    const last = active.at(-1);
    if (last && last[1] === i - 1) last[1] = i;
    else active.push([i, i]);
  });
  scenes.push({ id: "active", big: stats.activeDays, line: `days with a contribution, out of ${days.length}`, camera: "high", lit: active, shape: "days" });

  if (stats.streak && stats.streak.days >= 3) {
    const { from, to, days: length } = stats.streak;
    scenes.push({ id: "streak", big: length, line: `days in a row, ${longDate(from)} to ${longDate(to)}`, camera: "track", lit: [[dayOfYear(from), dayOfYear(to)]], shape: "days" });
  }
  if (stats.busiestDay && stats.busiestDay.count > 1) {
    const at = dayOfYear(stats.busiestDay.date);
    scenes.push({ id: "burst", big: stats.busiestDay.count, line: `in a single day, ${longDate(stats.busiestDay.date)}`, camera: "macro", lit: [[at, at]], shape: "days" });
  }
  const { month, count } = stats.busiestMonth;
  const first = days.findIndex((day) => Number(day.date.slice(5, 7)) === month + 1);
  const last = days.findLastIndex((day) => Number(day.date.slice(5, 7)) === month + 1);
  scenes.push({ id: "month", big: longMonth(days[first].date), line: `was the busiest month, with ${number(count)}`, camera: "near", lit: [[first, last]], shape: "days" });

  if (commits?.byHour && commits.sampled >= 20) {
    const hour = commits.byHour.indexOf(Math.max(...commits.byHour));
    const size = days.length / 24;
    scenes.push({
      id: "hour", big: clock(hour), line: "is when most commits land", camera: "front",
      lit: [[Math.ceil(hour * size), Math.min(end, Math.ceil((hour + 1) * size) - 1)]], shape: "hours",
    });
  }
  scenes.push({
    id: "grid", big: `That was ${year}`, line: "one square for every day", camera: "flat", shape: "grid", lit: all,
  });
  return scenes;
}
