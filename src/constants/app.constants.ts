export const APP_NAME = "GitHub Wrapped";

export const APP_HOST = "githubwrapped.devs.dev";

export const APP_ORIGIN = `https://${APP_HOST}`;

export const DAY_MS = 86_400_000;

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const YEAR = 2026;

export const FIRST_DAY = `${YEAR}-01-01`;

export const LAST_DAY = `${YEAR}-12-31`;

export const YEARS = Array.from({ length: 5 }, (_, i) => YEAR - i);

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const STILL_QUERY = `${REDUCED_MOTION_QUERY}, (max-width: 700px)`;

export const PAST_YEARS = YEARS.filter((year) => year !== YEAR);

export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
