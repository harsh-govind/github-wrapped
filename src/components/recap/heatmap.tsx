"use client";

import { useState, type SyntheticEvent } from "react";
import { scatter } from "@/lib/utils/scatter";
import { dayOfYear, fullDate, plural, weekday } from "@/lib/utils/dates";
import type { Day, HeatmapProps } from "@/types";
import { MONTHS } from "@/constants";

export function Heatmap({ year, days, scattered = false }: HeatmapProps) {
  const [picked, setPicked] = useState<Day | null>(null);
  const offset = weekday(`${year}-01-01`);
  function pick(event: SyntheticEvent) {
    const index = (event.target as HTMLElement).dataset.index;
    if (index) setPicked(days[Number(index)]);
  }
  return (
    <div className="heatmap">
      <div className="heatmap-scroll">
        <div
          className="heatmap-grid"
          onPointerOver={pick}
          onPointerDown={pick}
          onPointerLeave={() => setPicked(null)}
        >
          {MONTHS.map((month, i) => {
            const first = dayOfYear(
              `${year}-${String(i + 1).padStart(2, "0")}-01`,
            );
            return (
              <span
                key={month}
                style={{ gridColumn: Math.ceil((first + offset) / 7) + 1 }}
              >
                {month}
              </span>
            );
          })}
          {days.map((day, i) => {
            const slot = dayOfYear(day.date) + offset;
            const column = Math.floor(slot / 7);
            return (
              <i
                key={day.date}
                data-index={i}
                data-level={day.level}
                style={{
                  gridColumn: column + 1,
                  gridRow: (slot % 7) + 2,
                  ...(scattered && scatter(i, column)),
                }}
              />
            );
          })}
        </div>
      </div>
      <p className="heatmap-foot">
        <span>
          {picked ? (
            <>
              <b>
                {picked.count
                  ? plural(picked.count, "contribution")
                  : "No contributions"}
              </b>{" "}
              on {fullDate(picked.date)}
            </>
          ) : (
            "Point at a day to see its count"
          )}
        </span>
        <span aria-hidden="true">
          Less{" "}
          {[0, 1, 2, 3, 4].map((level) => (
            <i key={level} data-level={level} />
          ))}{" "}
          More
        </span>
      </p>
    </div>
  );
}
