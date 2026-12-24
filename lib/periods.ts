import { addDays, addMonths, daysInMonth, fullDate, longDate, longMonth, weekday } from "./dates.ts";
import { FIRST_DAY, LAST_DAY, YEAR } from "./edition.ts";

export const PERIODS = ["day", "week", "month", "year"] as const;
export type Period = (typeof PERIODS)[number];
export const isPeriod = (value: string): value is Period => (PERIODS as readonly string[]).includes(value);

/** The first and last day of the period that contains `date`, kept within the edition. Weeks start on Monday. */
export function span(period: Period, date: string): { from: string; to: string } {
  const month = date.slice(0, 7);
  switch (period) {
    case "day": return { from: date, to: date };
    case "week": {
      const from = addDays(date, -weekday(date));
      const to = addDays(from, 6);
      return { from: from < FIRST_DAY ? FIRST_DAY : from, to: to > LAST_DAY ? LAST_DAY : to };
    }
    case "month": return { from: `${month}-01`, to: `${month}-${daysInMonth(month)}` };
    case "year": return { from: FIRST_DAY, to: LAST_DAY };
  }
}

/** The start of the neighbouring period, or null at either end of the edition. */
export function step(period: Period, date: string, by: 1 | -1): string | null {
  if (period === "year") return null;
  const { from, to } = span(period, date);
  const next = period === "month" ? `${addMonths(from.slice(0, 7), by)}-01` : by === 1 ? addDays(to, 1) : addDays(from, -1);
  if (next < FIRST_DAY || next > LAST_DAY) return null;
  return span(period, next).from;
}

export function periodTitle(period: Period, date: string): string {
  const { from, to } = span(period, date);
  switch (period) {
    case "day": return fullDate(date);
    case "week": return `${longDate(from)} to ${from.slice(0, 7) === to.slice(0, 7) ? Number(to.slice(8)) : longDate(to)}`;
    case "month": return longMonth(from);
    case "year": return `All of ${YEAR}`;
  }
}

/** SQL that turns a `day` column into the first day of its period. */
export const bucket: Record<Exclude<Period, "year">, string> = {
  day: "day",
  week: `max(date(day, 'weekday 0', '-6 days'), '${FIRST_DAY}')`,
  month: "substr(day, 1, 7) || '-01'",
};
