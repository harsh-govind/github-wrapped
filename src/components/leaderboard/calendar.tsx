"use client";

import Link from "next/link";
import { useState } from "react";
import {
  addMonths,
  daysInMonth,
  fullDate,
  longMonth,
  plural,
  weekday,
} from "@/lib/utils/dates";
import { Avatar } from "@/components/common/avatar";
import type { CalendarProps } from "@/types";
import { WEEKDAYS } from "@/constants";

export function Calendar({ winners, date, today, picked }: CalendarProps) {
  const [month, setMonth] = useState(date.slice(0, 7));
  return (
    <section
      className="calendar"
      data-picked={picked || undefined}
      aria-label="Daily winners"
    >
      <div className="calendar-head">
        <h3 aria-live="polite">
          {longMonth(`${month}-01`)} {month.slice(0, 4)}
        </h3>
        <span>
          <button
            type="button"
            aria-label="Previous month"
            disabled={month.endsWith("-01")}
            onClick={() => setMonth(addMonths(month, -1))}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={month >= today.slice(0, 7) || month.endsWith("-12")}
            onClick={() => setMonth(addMonths(month, 1))}
          >
            →
          </button>
        </span>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map((label) => (
          <span key={label} aria-hidden="true">
            {label[0]}
          </span>
        ))}
        {Array.from({ length: daysInMonth(month) }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, "0")}`;
          const winner = winners[day];
          const style =
            i === 0 ? { gridColumnStart: weekday(day) + 1 } : undefined;
          if (day > today && !winner)
            return (
              <span key={day} className="cell" data-future style={style}>
                {i + 1}
              </span>
            );
          return (
            <Link
              key={day}
              href={`/leaderboard/day/${day}`}
              scroll={false}
              prefetch={false}
              className="cell"
              style={style}
              aria-current={picked && day === date ? "date" : undefined}
              aria-label={`${fullDate(day)}: ${winner ? `${winner.names}, ${plural(winner.count, "contribution")}` : "no contributions"}`}
            >
              <span>{i + 1}</span>
              {winner && <Avatar id={winner.id} size={18} />}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
