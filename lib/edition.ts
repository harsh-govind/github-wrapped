import { today } from "./dates.ts";

/**
 * The year this site is about. Recaps, badges, cards and videos cover it and nothing else; only
 * the leaderboard looks further back. Change the number to start the next edition.
 */
export const YEAR = 2026;
export const FIRST_DAY = `${YEAR}-01-01`;
export const LAST_DAY = `${YEAR}-12-31`;

/** The years with a leaderboard, newest first. */
export const YEARS = Array.from({ length: 5 }, (_, i) => YEAR - i);
export const yearOf = (day: string) => Number(day.slice(0, 4));
export const yearSpan = (year: number) => ({ from: `${year}-01-01`, to: `${year}-12-31` });

/** Today, or the last day of the edition once the year is over. */
export const currentDay = () => {
  const now = today();
  return now > LAST_DAY ? LAST_DAY : now;
};
