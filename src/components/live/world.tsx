"use client";

import Link from "next/link";
import { number, plural } from "@/lib/utils/dates";
import { Avatar } from "@/components/common/avatar";
import { Bars } from "@/components/common/bars";
import { Globe } from "@/components/live/globe";
import { ago, useLive } from "@/components/live/live-strip";
import { Scrub } from "@/components/common/scrub";

const names = new Intl.DisplayNames("en", { type: "region" });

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
              {plural(live.people, "developer")} on the leaderboard.{" "}
              {plural(live.week, "visit")} this week
              {top.length > 1 && ` from ${number(top.length)} countries`}.
            </p>
            {top.length > 0 && (
              <Bars
                title="Where from"
                note="Visits this week"
                rows={top.slice(0, 5).map(([code, value]) => ({
                  label: names.of(code) ?? code,
                  value,
                }))}
              />
            )}
            {live.latest.length > 0 && (
              <section className="latest">
                <h3>Latest recaps</h3>
                <ul>
                  {live.latest.map(({ id, login, secondsAgo }) => (
                    <li key={id}>
                      <Link
                        href={`/${login}`}
                        prefetch={false}
                        title={`${login}, ${ago(secondsAgo)}`}
                        aria-label={`${login}, ${ago(secondsAgo)}`}
                      >
                        <Avatar id={id} size={40} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
      <Globe places={live?.places ?? []} you={live?.you ?? null} />
    </Scrub>
  );
}
