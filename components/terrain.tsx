"use client";

import { useState, type PointerEvent } from "react";
import { MONTHS, longDate, number, shortDate, yearFraction } from "@/lib/dates";
import { hillPath } from "@/lib/hills";
import type { Milestone, Stats } from "@/lib/milestones";
import { Stone } from "./stone";

type Props = {
  year: number;
  weeks: Stats["weeks"];
  previousWeeks: Stats["weeks"] | null;
  milestones: Milestone[];
};

export function Terrain({ year, weeks, previousWeeks, milestones }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const slots = Math.max(weeks.length, previousWeeks?.length ?? 0);
  const peak = Math.max(1, ...weeks.map((w) => w.count), ...(previousWeeks ?? []).map((w) => w.count));
  const best = weeks.reduce((a, b) => (b.count > a.count ? b : a), weeks[0]);

  function track(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const week = Math.floor(((event.clientX - box.left) / box.width) * (365 / 7));
    setHovered(week >= 0 && week < slots ? week : null);
  }

  const current = hovered === null ? null : weeks[hovered];
  const previous = hovered === null ? null : previousWeeks?.[hovered];
  const range = current ?? previous;
  const bestAt = ((weeks.indexOf(best) + 0.5) / (365 / 7)) * 100;
  const left = hovered === null ? 0 : Math.min(((hovered + 0.5) / (365 / 7)) * 100, 100);

  return (
    <figure className="terrain">
      <figcaption className="terrain-key">
        <span>Contributions per week</span>
        <span className="key" data-series="current">{year}</span>
        {previousWeeks && <span className="key" data-series="previous">{year - 1}</span>}
      </figcaption>

      <div
        className="hills"
        role="img"
        aria-label={`Weekly contributions through ${year}. The busiest week was ${longDate(best.from)} to ${longDate(best.to)} with ${number(best.count)}.`}
        onPointerMove={track}
        onPointerDown={track}
        onPointerLeave={() => setHovered(null)}
      >
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
          {previousWeeks && <path className="hill-previous" d={hillPath(previousWeeks, year - 1, peak)} />}
          <path className="hill-current" d={hillPath(weeks, year, peak)} />
        </svg>
        {!range && (
          <p
            className="peak"
            data-side={bestAt > 70 ? "end" : undefined}
            style={{
              top: `${100 - (best.count / peak) * 100}%`,
              ...(bestAt > 70 ? { right: `${100 - bestAt}%` } : { left: `${bestAt}%` }),
            }}
          >
            <b>{number(best.count)}</b> in the busiest week
          </p>
        )}
        {range && (
          <>
            <span className="crosshair" style={{ left: `${left}%` }} />
            <div className="tip" style={{ left: `clamp(5.5rem, ${left}%, 100% - 5.5rem)` }}>
              <strong>{shortDate(range.from)} to {shortDate(range.to)}</strong>
              {current && <span className="key" data-series="current">{year}<b>{number(current.count)}</b></span>}
              {previous && <span className="key" data-series="previous">{year - 1}<b>{number(previous.count)}</b></span>}
            </div>
          </>
        )}
      </div>

      <div className="road">
        <nav className="road-stones" aria-label="Milestones along the year">
          {milestones.map((milestone) => {
            const at = yearFraction(milestone.date);
            return (
              <a
                key={milestone.id}
                href={`#${milestone.id}`}
                aria-label={`${milestone.title}, ${longDate(milestone.date)}`}
                data-side={at > 0.75 ? "end" : at < 0.25 ? "start" : undefined}
                style={{ left: `${at * 100}%` }}
              >
                <Stone kind={milestone.kind} />
                <span className="road-label" aria-hidden="true">
                  <b>{shortDate(milestone.date)}</b> {milestone.title}
                </span>
              </a>
            );
          })}
        </nav>
      </div>
      <ol className="road-months" aria-hidden="true">
        {MONTHS.map((month) => <li key={month}>{month}</li>)}
      </ol>
    </figure>
  );
}
