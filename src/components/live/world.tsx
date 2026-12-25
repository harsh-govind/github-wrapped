"use client";

import { number, plural } from "@/lib/utils/dates";
import { Bars } from "@/components/common/bars";
import { Globe } from "@/components/live/globe";
import { useLive } from "@/components/live/live-strip";
import { countryFlag, countryName } from "@/lib/live/country";
import { Scrub } from "@/components/common/scrub";

export function World() {
  const live = useLive();
  const countries = new Map<string, number>();
  for (const { country, week } of live?.places ?? [])
    countries.set(country, (countries.get(country) ?? 0) + week);
  const top = [...countries].sort((a, b) => b[1] - a[1]);
  return (
    <Scrub className="scene world">
      <div>
        <h2>
          Happening now, <span>all over the world.</span>
        </h2>
        {live && (
          <>
            <p className="lead">
              {live.people > 0 &&
                `${plural(live.people, "developer")} on the leaderboard. `}
              {plural(live.week, "visit")} this week
              {top.length > 1 && ` from ${number(top.length)} countries`}.
            </p>
            {top.length > 0 && (
              <Bars
                title="Where from"
                note="Visits this week"
                rows={top.slice(0, 5).map(([code, value]) => ({
                  label: `${countryFlag(code)}  ${countryName(code)}`,
                  value,
                }))}
              />
            )}
          </>
        )}
      </div>
      <Globe places={live?.places ?? []} you={live?.you ?? null} />
    </Scrub>
  );
}
