import { DAY_MS } from "@/constants";

const toMs = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

export const dayOfYear = (iso: string) =>
  Math.round((toMs(iso) - toMs(`${iso.slice(0, 4)}-01-01`)) / DAY_MS);

export const daysInYear = (year: number) => dayOfYear(`${year}-12-31`) + 1;

export const yearFraction = (iso: string) =>
  (dayOfYear(iso) + 0.5) / daysInYear(Number(iso.slice(0, 4)));

export const weekday = (iso: string) =>
  (new Date(toMs(iso)).getUTCDay() + 6) % 7;

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  });
  return (iso: string) => format.format(toMs(iso));
};

export const longDate = formatter({ month: "long", day: "numeric" });
export const shortDate = formatter({ month: "short", day: "numeric" });
export const fullDate = formatter({
  weekday: "long",
  month: "long",
  day: "numeric",
});
export const shortMonth = formatter({ month: "short" });
export const longMonth = formatter({ month: "long" });

const minute = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  hourCycle: "h23",
  timeZone: "UTC",
});
export const utcTime = (date: Date) => `${minute.format(date)} UTC`;

export const number = (n: number) => n.toLocaleString("en-US");
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${number(n)} ${n === 1 ? one : many}`;

export const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) =>
  Math.round((toMs(to) - toMs(from)) / DAY_MS);

export const addDays = (iso: string, days: number) =>
  dayOf(toMs(iso) + days * DAY_MS);

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toMs(value);
  return !Number.isNaN(ms) && dayOf(ms) === value;
}
export const isMonth = (value: string) => isDay(`${value}-01`);

export const addMonths = (month: string, by: number) =>
  new Date(
    Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + by, 1),
  )
    .toISOString()
    .slice(0, 7);
export const daysInMonth = (month: string) =>
  Number(addDays(`${addMonths(month, 1)}-01`, -1).slice(8));

export const isOver = (iso: string, now: number) =>
  now >= toMs(iso) + DAY_MS + DAY_MS / 2;

export const today = () => dayOf(Date.now());
