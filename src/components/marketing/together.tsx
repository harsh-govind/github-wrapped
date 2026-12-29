import { connection } from "next/server";

import { Scrub } from "@/components/common/scrub";
import { Heatmap } from "@/components/recap/heatmap";
import { TOGETHER_MINIMUM, YEAR } from "@/constants";
import { boardVersion } from "@/lib/leaderboard/cached";
import { boardTotals } from "@/lib/marketing/data";
import { longDate, number } from "@/lib/utils/dates";
import { currentDay } from "@/lib/utils/edition";

export async function Together() {
  await connection();
  const totals = await boardTotals(await boardVersion(), currentDay());
  if (totals.developers < TOGETHER_MINIMUM) return null;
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
    <Scrub className="gather" pinned>
      <div className="scene pin">
        <h2>
          Everyone’s {YEAR}, <span>added together.</span>
        </h2>
        <dl className="big-facts">
          {facts.map(([value, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <Heatmap year={YEAR} days={totals.days} scattered />
      </div>
    </Scrub>
  );
}
