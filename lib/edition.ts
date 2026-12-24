import { today } from "./dates.ts";

/**
 * The one year this site is about. Recaps, badges, cards and the leaderboard all cover it and
 * nothing else. Change the number to start the next edition.
 */
export const YEAR = 2026;
export const FIRST_DAY = `${YEAR}-01-01`;
export const LAST_DAY = `${YEAR}-12-31`;

/** Today, or the last day of the edition once the year is over. */
export const currentDay = () => {
  const now = today();
  return now > LAST_DAY ? LAST_DAY : now;
};
