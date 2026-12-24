import { connection } from "next/server";

import { Heatmap } from "@/components/recap/heatmap";
import { YEAR } from "@/constants";
import { boardVersion } from "@/lib/leaderboard/cached";
import { boardTotals } from "@/lib/marketing/data";
import { longDate, number } from "@/lib/utils/dates";
import { currentDay } from "@/lib/utils/edition";

export async function Together() {
  await connection();
  const totals = await boardTotals(await boardVersion(), currentDay());
  const facts = [
    [
      number(totals.total),
      `contributions by ${number(totals.developers)} people`,
    ],
    [
      longDate(totals.busiest.date),
      `the busiest day, ${number(totals.busiest.count)}`,
    ],
    [totals.weekday, "the busiest weekday"],
    [`${Math.round(totals.weekendShare * 100)}%`, "made on weekends"],
  ];
  return (
    <>
      <dl className="big-facts">
        {facts.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Heatmap year={YEAR} days={totals.days} />
    </>
  );
}
