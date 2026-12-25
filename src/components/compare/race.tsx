"use client";

import { useState, type PointerEvent } from "react";
import { dayOfYear, daysInYear, longDate, number } from "@/lib/utils/dates";
import type { RaceProps, Runner } from "@/types";
import { MONTHS, RACE_CHART } from "@/constants";

function ceiling(value: number) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(10, value)));
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10]
    .map((n) => n * unit)
    .find((n) => n >= value)!;
}

export function Race({ a, b, year, first }: RaceProps) {
  const [day, setDay] = useState<number | null>(null);
  const span = daysInYear(year);
  const length = Math.max(a.totals.length, b.totals.length);
  const top = ceiling(Math.max(a.totals.at(-1) ?? 0, b.totals.at(-1) ?? 0));
  const x = (i: number) => (i / (span - 1)) * RACE_CHART.width;
  const y = (value: number) =>
    RACE_CHART.height - (value / top) * RACE_CHART.height;
  const line = ({ totals }: Runner) =>
    totals
      .map(
        (value, i) =>
          `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(value).toFixed(1)}`,
      )
      .join("");
  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setDay(
      Math.max(
        0,
        Math.min(
          length - 1,
          Math.round(((event.clientX - box.left) / box.width) * (span - 1)),
        ),
      ),
    );
  }
  const at = day ?? length - 1;
  const date = new Date(Date.parse(`${first}T00:00:00Z`) + at * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return (
    <figure className="race">
      <figcaption>
        <span>{day === null ? "So far" : longDate(date)}</span>
        {[a, b].map(({ login, totals }, i) => (
          <span key={login} data-side={i ? "b" : "a"}>
            <i /> {login} <b>{number(totals[at] ?? 0)}</b>
          </span>
        ))}
      </figcaption>
      <div
        className="race-plot"
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => setDay(null)}
      >
        <svg
          viewBox={`0 0 ${RACE_CHART.width} ${RACE_CHART.height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Contributions through ${year}: ${a.login} ${number(a.totals.at(-1) ?? 0)}, ${b.login} ${number(b.totals.at(-1) ?? 0)}`}
        >
          {[0, 0.5, 1].map((part) => (
            <line
              key={part}
              x1="0"
              x2={RACE_CHART.width}
              y1={RACE_CHART.height * part}
              y2={RACE_CHART.height * part}
            />
          ))}
          <g>
            <path data-side="b" d={line(b)} />
            <path data-side="a" d={line(a)} />
          </g>
          {day !== null && (
            <line
              className="race-day"
              x1={x(day)}
              x2={x(day)}
              y1="0"
              y2={RACE_CHART.height}
            />
          )}
        </svg>
        {day !== null &&
          [a, b].map(({ login, totals }, i) => (
            <i
              key={login}
              data-side={i ? "b" : "a"}
              className="race-dot"
              style={{
                left: `${(x(day) / RACE_CHART.width) * 100}%`,
                top: `${(y(totals[day] ?? 0) / RACE_CHART.height) * 100}%`,
              }}
            />
          ))}
        {[1, 0.5].map((part) => (
          <span
            key={part}
            className="race-tick"
            style={{ top: `${(1 - part) * 100}%` }}
          >
            {number(top * part)}
          </span>
        ))}
      </div>
      <div className="race-months" aria-hidden="true">
        {MONTHS.map((month, i) => (
          <span
            key={month}
            style={{
              left: `${(dayOfYear(`${year}-${String(i + 1).padStart(2, "0")}-01`) / span) * 100}%`,
            }}
          >
            {month}
          </span>
        ))}
      </div>
    </figure>
  );
}
