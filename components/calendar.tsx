"use client";

import { useState, type SyntheticEvent } from "react";
import { MONTHS, dayOfYear, fullDate, plural, weekday } from "@/lib/dates";
import type { Day } from "@/lib/github";

export function Calendar({ year, days }: { year: number; days: Day[] }) {
  const [picked, setPicked] = useState<Day | null>(null);
  const offset = weekday(`${year}-01-01`);

  function pick(event: SyntheticEvent) {
    const index = (event.target as HTMLElement).dataset.index;
    if (index) setPicked(days[Number(index)]);
  }

  return (
    <div className="calendar">
      <p className="readout" aria-live="off">
        {picked
          ? <><b>{fullDate(picked.date)}</b> {picked.count ? plural(picked.count, "contribution") : "No contributions"}</>
          : "Point at a day to see its count."}
      </p>
      <div className="calendar-scroll">
        <div className="calendar-grid" onPointerOver={pick} onPointerDown={pick} onPointerLeave={() => setPicked(null)}>
          {MONTHS.map((month, i) => {
            const first = dayOfYear(`${year}-${String(i + 1).padStart(2, "0")}-01`);
            return (
              <span key={month} className="calendar-month" style={{ gridColumn: Math.ceil((first + offset) / 7) + 1 }}>
                {month}
              </span>
            );
          })}
          {days.map((day, i) => {
            const slot = dayOfYear(day.date) + offset;
            return (
              <i
                key={day.date}
                data-index={i}
                data-level={day.level}
                style={{ gridColumn: Math.floor(slot / 7) + 1, gridRow: (slot % 7) + 2 }}
              />
            );
          })}
        </div>
      </div>
      <p className="calendar-key" aria-hidden="true">
        Less {[0, 1, 2, 3, 4].map((level) => <i key={level} data-level={level} />)} More
      </p>
    </div>
  );
}
