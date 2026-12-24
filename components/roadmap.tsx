"use client";

import { useEffect, useRef } from "react";
import { MONTHS, shortDate, yearFraction } from "@/lib/dates";
import type { Milestone } from "@/lib/milestones";

/** The milestones in order. The line above them fills in as you read down the year. */
export function Roadmap({ milestones }: { milestones: Milestone[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let queued = 0;
    const measure = () => {
      queued = 0;
      const rows = [...(root.current?.querySelectorAll("li") ?? [])];
      const line = innerHeight * 0.6;
      let reached = 0;
      rows.forEach((row, i) => {
        const passed = row.getBoundingClientRect().top < line;
        row.toggleAttribute("data-passed", passed);
        if (passed) reached = yearFraction(milestones[i].date);
      });
      root.current?.style.setProperty("--reached", String(reached));
    };
    const queue = () => { queued ||= requestAnimationFrame(measure); };
    measure();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(queued);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
    };
  }, [milestones]);

  return (
    <div className="roadmap" ref={root}>
      <div className="roadmap-line" aria-hidden="true">
        <div>{MONTHS.map((month) => <span key={month}>{month}</span>)}</div>
        <p>
          <b />
          {milestones.map(({ id, date }) => <i key={id} style={{ left: `${yearFraction(date) * 100}%` }} />)}
        </p>
      </div>
      <ol>
        {milestones.map((milestone) => (
          <li key={milestone.id} id={milestone.id}>
            <time dateTime={milestone.date}>{shortDate(milestone.date)}</time>
            <div>
              <h3>{milestone.url ? <a href={milestone.url}>{milestone.title}</a> : milestone.title}</h3>
              {milestone.detail && <p>{milestone.detail}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
