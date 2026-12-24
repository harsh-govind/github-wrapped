import { today } from "@/lib/utils/dates";
import { LAST_DAY } from "@/constants";

export const yearOf = (day: string) => Number(day.slice(0, 4));
export const yearSpan = (year: number) => ({
  from: `${year}-01-01`,
  to: `${year}-12-31`,
});

export const currentDay = () => {
  const now = today();
  return now > LAST_DAY ? LAST_DAY : now;
};
