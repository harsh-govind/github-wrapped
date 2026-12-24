"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Board } from "@/lib/board";
import { WEEKDAYS, addMonths, daysInMonth, fullDate, longMonth, number, plural, weekday } from "@/lib/dates";
import { leaders, places, standings, winners, type RaceDay, type Racer } from "@/lib/race";
import { Avatar } from "./avatar";

const LANES = 8;
const STEP = 550; // milliseconds a replayed day stays on screen

type Props = { board: Board; me: number | null; hasNext: boolean };

export function Race({ board, me, hasNext }: Props) {
  const { days, racers, month } = board;
  const track = useRef<HTMLElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [replay, setReplay] = useState<number | null>(null);
  useCatchUp(board.stale);

  const table = useMemo(() => standings(days, racers), [days, racers]);
  const leading = useMemo(() => new Set(leaders(table)), [table]);

  // Opens on the latest day anyone committed.
  const latest = days.findLast((day) => Object.keys(day.counts).length > 0) ?? days.at(-1);
  const day = replay !== null ? days[replay] : (days.find((d) => d.date === picked) ?? latest);

  useEffect(() => {
    if (replay === null) return;
    const last = replay >= days.length - 1;
    const timer = setTimeout(() => setReplay(last ? null : replay + 1), last ? 3500 : STEP);
    return () => clearTimeout(timer);
  }, [replay, days.length]);

  const counts = useMemo(() => {
    if (replay === null) return day?.counts ?? {};
    const totals: Record<number, number> = {};
    for (const { counts } of days.slice(0, replay + 1)) {
      for (const [id, count] of Object.entries(counts)) totals[Number(id)] = (totals[Number(id)] ?? 0) + count;
    }
    return totals;
  }, [replay, day, days]);

  if (!day) return null;
  const index = days.indexOf(day);
  const name = longMonth(`${month}-01`);

  function pick(date: string) {
    setReplay(null);
    setPicked(date);
  }

  return (
    <>
      <section className="track" ref={track} aria-label="Race">
        <div className="track-inner">
          <div className="track-head">
            <div>
              <h2>{replay === null ? fullDate(day.date) : `${name} ${Number(day.date.slice(8))}`}</h2>
              <p aria-live="polite">
                {replay === null ? <Result day={day} racers={racers} /> : `Commits so far in ${name}`}
              </p>
            </div>
            <div className="track-controls">
              <button type="button" aria-label="Previous day" disabled={index === 0} onClick={() => pick(days[index - 1].date)}><Arrow flip /></button>
              <button type="button" aria-label="Next day" disabled={index === days.length - 1} onClick={() => pick(days[index + 1].date)}><Arrow /></button>
              {racers.length > 0 && days.length > 1 && (
                <button type="button" className="button" onClick={() => setReplay(replay === null ? 0 : null)}>
                  {replay === null ? `Replay ${name}` : "Stop"}
                </button>
              )}
            </div>
          </div>
          <Lanes racers={racers} counts={counts} leading={leading} me={me} />
          <p className="track-foot">
            {board.loading.length > 0 && <span>Fetching commits for {plural(board.loading.length, "person", "people")}. This updates by itself.</span>}
            {replay === null && Object.keys(day.counts).length > 0 && (
              <Link href={`/race/${month}/${day.date.slice(8)}`} prefetch={false}>See every commit from this day</Link>
            )}
          </p>
        </div>
      </section>

      <div className="board">
        <section aria-labelledby="calendar-title">
          <div className="board-head">
            <h2 id="calendar-title">{name} {month.slice(0, 4)}</h2>
            <nav aria-label="Month">
              <Link href={`/race/${addMonths(month, -1)}`} prefetch={false} aria-label="Previous month"><Arrow flip /></Link>
              {hasNext && <Link href={`/race/${addMonths(month, 1)}`} prefetch={false} aria-label="Next month"><Arrow /></Link>}
            </nav>
          </div>
          <Month
            days={days} racers={racers} leading={leading} selected={day.date}
            onPick={(date) => {
              pick(date);
              track.current?.scrollIntoView({ block: "nearest" });
            }}
          />
        </section>

        <section aria-labelledby="standings-title">
          <div className="board-head"><h2 id="standings-title">Standings</h2></div>
          {racers.length === 0 ? (
            <p className="board-empty">Nobody has joined yet. The first person to sign in takes the lead.</p>
          ) : (
            <>
              <p className="strip-key">
                <span><i data-state="won" /> Won the day</span>
                <span><i data-state="active" /> Committed</span>
              </p>
              <ol className="standings">
                {table.map((row) => {
                  const racer = racers.find((r) => r.id === row.id)!;
                  return (
                    <li key={row.id} data-leader={leading.has(row.id) || undefined}>
                      <span className="standing-rank">{row.rank}</span>
                      <Avatar id={row.id} size={44} leader={leading.has(row.id)} />
                      <span className="standing-name">
                        <Link href={`/${racer.login}/${month.slice(0, 4)}`} prefetch={false}>{racer.login}</Link>
                        {row.id === me && <em>You</em>}
                      </span>
                      <span className="standing-score">
                        <b>{plural(row.wins, "day")} won</b>
                        {plural(row.commits, "commit")}
                      </span>
                      <span className="strip" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${daysInMonth(month)}, 1fr)` }}>
                        {days.map((d) => (
                          <i
                            key={d.date}
                            data-state={d.over && winners(d.counts).includes(row.id) ? "won" : d.counts[row.id] ? "active" : undefined}
                          />
                        ))}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </>
          )}

          {board.champions.length > 0 && (
            <>
              <h3 className="champions-title">{month.slice(0, 4)} champions</h3>
              <ol className="champions">
                {board.champions.map((champion) => (
                  <li key={champion.month}>
                    <Link href={`/race/${champion.month}`} prefetch={false}>
                      <span>{longMonth(`${champion.month}-01`)}</span>
                      {champion.ids.map((id) => <Avatar key={id} id={id} size={28} />)}
                      <strong>{champion.ids.map((id) => racers.find((r) => r.id === id)!.login).join(" and ")}</strong>
                      <span>{plural(champion.wins, "day")}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>
    </>
  );
}

/** Asks the server again while it is still collecting commits, then stops. */
function useCatchUp(stale: boolean) {
  const router = useRouter();
  const tries = useRef(0);
  useEffect(() => {
    if (!stale) {
      tries.current = 0;
      return;
    }
    const timer = setInterval(() => {
      if (tries.current++ < 20) router.refresh();
      else clearInterval(timer);
    }, 4000);
    return () => clearInterval(timer);
  }, [stale, router]);
}

function Result({ day, racers }: { day: RaceDay; racers: Racer[] }) {
  const ids = winners(day.counts);
  if (racers.length === 0) return <>The track is empty. Sign in to take the first lane.</>;
  if (ids.length === 0) return <>{day.over ? "Nobody committed." : "No commits yet. The day is wide open."}</>;
  const names = ids.map((id) => racers.find((racer) => racer.id === id)?.login);
  const count = plural(day.counts[ids[0]], "commit");
  const who = <strong>{names.length > 2 ? `${names.length} people` : names.join(" and ")}</strong>;
  if (ids.length > 1) return <>{who} {day.over ? "tied" : "are tied"} on {count}</>;
  return day.over ? <>{who} won with {count}</> : <>{who} leads with {count}. The day isn’t over yet.</>;
}

type LanesProps = { racers: Racer[]; counts: Record<number, number>; leading: Set<number>; me: number | null };

function Lanes({ racers, counts, leading, me }: LanesProps) {
  const [all, setAll] = useState(false);
  const order = places(counts, racers);
  const peak = Math.max(1, order[0]?.count ?? 0);
  const shown = all ? order.length : Math.min(order.length, LANES);
  const rows = Math.max(shown, 3);

  return (
    <>
      <div className="lanes" style={{ "--rows": rows } as React.CSSProperties}>
        <span className="line-start" aria-hidden="true" />
        <span className="line-finish" aria-hidden="true" />
        {/* Kept in a fixed order so each racer slides to a new lane instead of being redrawn. */}
        {racers.map((racer) => {
          const lane = order.findIndex((place) => place.id === racer.id);
          const { count, rank } = order[lane];
          return (
            <div
              key={racer.id}
              className="lane"
              aria-hidden="true"
              data-first={(rank === 1 && count > 0) || undefined}
              data-idle={count === 0 || undefined}
              data-hidden={lane >= shown || undefined}
              style={{ "--lane": lane, "--at": count / peak } as React.CSSProperties}
            >
              <span className="lane-trail" />
              <span className="lane-racer">
                <Avatar id={racer.id} size={44} leader={leading.has(racer.id)} />
                <span className="lane-label">
                  <b>{number(count)}</b>
                  <span>{racer.id === me ? "You" : racer.login}</span>
                </span>
              </span>
            </div>
          );
        })}
      </div>
      <ol className="sr-only">
        {order.map(({ id, count }) => (
          <li key={id}>{racers.find((racer) => racer.id === id)!.login}: {plural(count, "commit")}</li>
        ))}
      </ol>
      {order.length > LANES && (
        <button type="button" className="lanes-more" onClick={() => setAll(!all)}>
          {all ? `Show the top ${LANES}` : `Show all ${order.length}`}
        </button>
      )}
    </>
  );
}

type MonthProps = {
  days: RaceDay[]; racers: Racer[]; leading: Set<number>; selected: string; onPick: (date: string) => void;
};

function Month({ days, racers, leading, selected, onPick }: MonthProps) {
  const first = days[0].date;
  const length = daysInMonth(first.slice(0, 7));
  return (
    <div className="month">
      {WEEKDAYS.map((label) => <span key={label} className="month-weekday" aria-hidden="true">{label}</span>)}
      {Array.from({ length }, (_, i) => {
        const day = days[i];
        const style = i === 0 ? { gridColumnStart: weekday(first) + 1 } : undefined;
        if (!day) return <span key={i} className="cell" data-future style={style}><time>{i + 1}</time></span>;
        const ids = winners(day.counts);
        const names = ids.map((id) => racers.find((racer) => racer.id === id)?.login).join(" and ");
        const best = ids.length ? day.counts[ids[0]] : 0;
        return (
          <button
            key={day.date} type="button" className="cell" style={style}
            data-open={!day.over || undefined}
            aria-pressed={day.date === selected}
            aria-label={`${fullDate(day.date)}: ${ids.length ? `${names} ${day.over ? "won" : "leading"} with ${plural(best, "commit")}` : "no commits"}`}
            onClick={() => onPick(day.date)}
          >
            <time>{i + 1}</time>
            {ids.length > 0 && (
              <>
                <span className="cell-faces">
                  {ids.slice(0, 2).map((id) => <Avatar key={id} id={id} size={44} leader={leading.has(id)} />)}
                </span>
                <span className="cell-name">{ids.length > 2 ? `${ids.length} tied` : names}</span>
                <b>{number(best)}</b>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Arrow({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
