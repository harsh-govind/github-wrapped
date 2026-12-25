import {
  addDays,
  addMonths,
  daysInMonth,
  fullDate,
  longDate,
  longMonth,
  weekday,
} from "@/lib/utils/dates";
import { yearOf, yearSpan } from "@/lib/utils/edition";
import type { Period } from "@/types";
import { PERIODS } from "@/constants";

export const isPeriod = (value: string): value is Period =>
  (PERIODS as readonly string[]).includes(value);

export function span(
  period: Period,
  date: string,
): { from: string; to: string } {
  const month = date.slice(0, 7);
  const year = yearSpan(yearOf(date));
  switch (period) {
    case "day":
      return { from: date, to: date };
    case "week": {
      const from = addDays(date, -weekday(date));
      const to = addDays(from, 6);
      return {
        from: from < year.from ? year.from : from,
        to: to > year.to ? year.to : to,
      };
    }
    case "month":
      return { from: `${month}-01`, to: `${month}-${daysInMonth(month)}` };
    case "year":
      return year;
  }
}

export function step(period: Period, date: string, by: 1 | -1): string | null {
  if (period === "year") return null;
  const { from, to } = span(period, date);
  const next =
    period === "month"
      ? `${addMonths(from.slice(0, 7), by)}-01`
      : by === 1
        ? addDays(to, 1)
        : addDays(from, -1);
  if (yearOf(next) !== yearOf(date)) return null;
  return span(period, next).from;
}

export function periodTitle(period: Period, date: string): string {
  const { from, to } = span(period, date);
  switch (period) {
    case "day":
      return fullDate(date);
    case "week":
      return `${longDate(from)} to ${from.slice(0, 7) === to.slice(0, 7) ? Number(to.slice(8)) : longDate(to)}`;
    case "month":
      return longMonth(from);
    case "year":
      return `All of ${yearOf(date)}`;
  }
}

export const bucket: Record<Exclude<Period, "year">, string> = {
  day: "day",
  week: `greatest(to_char(date_trunc('week', day::date), 'YYYY-MM-DD'), substr(day, 1, 4) || '-01-01')`,
  month: "substr(day, 1, 7) || '-01'",
};
