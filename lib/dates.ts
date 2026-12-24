/** All dates are ISO day strings (YYYY-MM-DD), compared and formatted in UTC. */
const DAY = 86_400_000;

const toMs = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

export const dayOfYear = (iso: string) =>
  Math.round((toMs(iso) - toMs(`${iso.slice(0, 4)}-01-01`)) / DAY);

export const daysInYear = (year: number) => dayOfYear(`${year}-12-31`) + 1;

/** Where a day falls along the year, 0 to 1, measured at the middle of the day. */
export const yearFraction = (iso: string) =>
  (dayOfYear(iso) + 0.5) / daysInYear(Number(iso.slice(0, 4)));

/** 0 is Monday. */
export const weekday = (iso: string) => (new Date(toMs(iso)).getUTCDay() + 6) % 7;

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
  return (iso: string) => format.format(toMs(iso));
};

export const longDate = formatter({ month: "long", day: "numeric" });
export const shortDate = formatter({ month: "short", day: "numeric" });
export const fullDate = formatter({ weekday: "long", month: "long", day: "numeric" });
export const shortMonth = formatter({ month: "short" });
export const longMonth = formatter({ month: "long" });

export const number = (n: number) => n.toLocaleString("en-US");
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${number(n)} ${n === 1 ? one : many}`;

export const MONTHS = Array.from({ length: 12 }, (_, i) =>
  shortMonth(`2024-${String(i + 1).padStart(2, "0")}-01`),
);
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (iso: string, days: number) => dayOf(toMs(iso) + days * DAY);

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toMs(value);
  return !Number.isNaN(ms) && dayOf(ms) === value; // rejects the likes of Feb 30
}
export const isMonth = (value: string) => isDay(`${value}-01`);

/** "2026-12" moved by a number of months. */
export const addMonths = (month: string, by: number) =>
  new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + by, 1)).toISOString().slice(0, 7);
export const daysInMonth = (month: string) =>
  Number(addDays(`${addMonths(month, 1)}-01`, -1).slice(8));

/** A day is over everywhere on Earth 12 hours after it ends in UTC. */
export const isOver = (iso: string, now: number) => now >= toMs(iso) + DAY + DAY / 2;

export const today = () => dayOf(Date.now());
