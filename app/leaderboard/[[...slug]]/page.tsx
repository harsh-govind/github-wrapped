import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { Calendar } from "@/components/calendar";
import { Pager } from "@/components/pager";
import { Refresher } from "@/components/refresher";
import { Scrub } from "@/components/scrub";
import { currentMember } from "@/lib/auth";
import { addDays, isDay, longDate, number, plural } from "@/lib/dates";
import { currentDay, YEAR, YEARS, yearOf, yearSpan } from "@/lib/edition";
import { PERIODS, isPeriod, periodTitle, span, step, type Period } from "@/lib/periods";
import { dayCommits, latestDay, ranking, winners, type DayCommit, type Person, type Row, type Winner } from "@/lib/ranking";
import { isLoading, missingFrom, syncAll, syncPast } from "@/lib/sync";

type Props = PageProps<"/leaderboard/[[...slug]]">;

const TABS: Record<Period, string> = { day: "Day", week: "Week", month: "Month", year: "Year" };
const PAST: Record<Exclude<Period, "year">, string> = { day: "Every day so far.", week: "Every week so far.", month: "Every month so far." };

export const metadata: Metadata = {
  title: "Leaderboard",
  description: `Who made the most GitHub contributions each day, week, month and year, from ${YEARS.at(-1)} to ${YEAR}.`,
};

export default function LeaderboardPage(props: Props) {
  return (
    <main className="board">
      <Suspense fallback={<p className="scene empty" role="status">Loading the leaderboard</p>}><Board {...props} /></Suspense>
    </main>
  );
}

const pageOf = (value: string | string[] | undefined) => Math.max(1, Math.floor(Number(value)) || 1);

async function Board({ params, searchParams }: Props) {
  await connection();
  const [{ slug = [] }, query] = await Promise.all([params, searchParams]);
  const today = currentDay();
  // "/leaderboard/2025" is that whole year; anything else is a period, with a day inside it.
  const wholeYear = slug.length === 1 && YEARS.some((year) => String(year) === slug[0]);
  const [period = "year", asked] = wholeYear ? ["year", yearSpan(Number(slug[0])).to] : slug;
  if (slug.length > 2 || !isPeriod(period) || (asked !== undefined && !isDay(asked))) notFound();

  const date = asked ?? (period === "day" ? await latestDay(YEAR, today) : today);
  const year = yearOf(date);
  // Tomorrow has already begun for people east of UTC.
  if (!YEARS.includes(year) || (date > addDays(today, 1) && !(wholeYear && year === YEAR))) notFound();

  const me = await currentMember();
  const page = pageOf(query.page);
  const past = pageOf(query.past);
  const { from } = span(period, date);
  after(() => (year === YEAR ? syncAll(from) : syncPast(year)));

  const [board, history, waiting, missing, daily] = await Promise.all([
    ranking(period, date, page, 10, me?.id),
    period === "year" ? null : winners(period, past, 7, yearSpan(year)),
    me ? isLoading(me.id) : false,
    missingFrom(year),
    winners("day", 1, 366, yearSpan(year)),
  ]);
  const base = wholeYear ? `/leaderboard/${year}` : asked ? `/leaderboard/${period}/${asked}` : `/leaderboard/${period}`;
  const link = (next: { page?: number; past?: number }) => {
    const values = Object.entries({ page, past, ...next }).filter(([, n]) => n > 1).map(([key, n]) => [key, String(n)]);
    return values.length ? `${base}?${new URLSearchParams(values)}` : base;
  };
  const byDay = Object.fromEntries(daily.items.filter(({ people }) => people.length > 0).map(({ start, people, count }) => [
    start, { id: people[0].id, names: people.map(({ login }) => login).join(" and "), count },
  ]));
  const earlier = step(period, date, -1);
  const later = step(period, date, 1);
  const tab = (p: Period) => {
    if (p === "year") return year === YEAR ? "/leaderboard" : `/leaderboard/${year}`;
    return year === YEAR ? `/leaderboard/${p}` : `/leaderboard/${p}/${yearSpan(year).to}`;
  };
  const list = <Ranking missing={missing} period={period} date={date} board={board} me={me} waiting={waiting} pager={<Pager label="Ranking pages" page={board.page} pages={board.pages} href={(p) => link({ page: p })} />} />;
  const of = year === YEAR ? "" : `, ${year}`; // months and days are this year's unless they say otherwise
  const when = {
    year: `in ${year}`, month: `in ${periodTitle("month", date)}${of.replace(",", "")}`,
    week: `${periodTitle("week", date)}${of}`, day: `on ${longDate(date)}${of}`,
  }[period];

  return (
    <>
      <header className="scene board-top">
        <h1>Who shipped <span>the most {when}.</span></h1>
        <Calendar key={date} winners={byDay} date={date} today={today} picked={period === "day"} />
        <div className="board-bar">
          <nav aria-label="Period">
            {PERIODS.toReversed().map((p) => (
              <Link key={p} href={tab(p)} aria-current={p === period ? "page" : undefined}>{TABS[p]}</Link>
            ))}
          </nav>
          {period !== "year" && (
            <span className="steps">
              {earlier ? <Link href={`/leaderboard/${period}/${earlier}`} scroll={false} aria-label="Previous">←</Link> : <span aria-hidden="true">←</span>}
              {later && later <= today ? <Link href={`/leaderboard/${period}/${later}`} scroll={false} aria-label="Next">→</Link> : <span aria-hidden="true">→</span>}
            </span>
          )}
          <nav className="years" aria-label="Year">
            {YEARS.map((y) => (
              <Link key={y} href={y === YEAR ? "/leaderboard" : `/leaderboard/${y}`} aria-current={y === year ? "page" : undefined}>{y}</Link>
            ))}
          </nav>
        </div>
      </header>

      <Scrub className="scene ranks">{list}</Scrub>

      {history && period !== "year" && history.total > 0 && (
        <Scrub className="scene part ranks">
          <h2>{PAST[period]}</h2>
          <History period={period} items={history.items} />
          <Pager label="Winner pages" page={history.page} pages={history.pages} href={(p) => link({ past: p })} />
        </Scrub>
      )}
    </>
  );
}

type RankingProps = {
  period: Period; date: string; me: Person | null; waiting: boolean; missing: number; pager: ReactNode;
  board: Awaited<ReturnType<typeof ranking>>;
};

async function Ranking({ period, date, board, me, waiting, missing, pager }: RankingProps) {
  const pinned = board.me && !board.items.includes(board.me) ? board.me : null;
  const rows = pinned ? [...board.items, pinned] : board.items;
  const commits = period === "day" ? await dayCommits(date, rows.map((row) => row.id), 20) : null;
  return (
    <>
      {waiting && <p className="notice" role="status">Fetching your contributions from GitHub. This page updates by itself.<Refresher /></p>}
      {!waiting && missing > 0 && <p className="notice" role="status">Still fetching this year for {plural(missing, "person", "people")}. This page updates by itself.<Refresher /></p>}
      {board.total === 0 ? (
        <p className="empty">
          No contributions {period === "year" ? "yet" : "here"}.
        </p>
      ) : (
        <ol className="rows">
          {rows.map((row, i) => (
            <Place key={row.id} row={row} index={i} mine={row.id === me?.id} pinned={row === pinned} period={period} commits={commits?.get(row.id)} />
          ))}
        </ol>
      )}
      {pager}
      <p className="board-foot">
        <Link className="button quiet" href="/#profile">Add someone</Link>
        <span>Everyone looked up here is listed, by GitHub contributions. <Link href="/policy#counting">How it counts</Link></span>
      </p>
    </>
  );
}

type PlaceProps = { row: Row; index: number; mine: boolean; pinned: boolean; period: Period; commits?: DayCommit[] };

function Place({ row, index, mine, pinned, period, commits }: PlaceProps) {
  const peak = Math.max(1, ...row.shape);
  const cells = (
    <>
      <span className="row-place">{number(row.place)}</span>
      <Avatar id={row.id} size={32} />
      <span className="row-name">
        <Link href={`/${row.login}`} prefetch={false}>{row.login}</Link>{mine && <em>you</em>}
      </span>
      {period !== "day" && (
        <>
          <span className="row-shape" aria-hidden="true">{row.shape.map((n, i) => <i key={i} style={{ height: `${n ? Math.max(8, (n / peak) * 100) : 0}%` }} />)}</span>
          <span className="row-dim">{plural(row.activeDays, "active day")}</span>
          <span className="row-dim">{plural(row.daysWon, "day")} won</span>
        </>
      )}
      <span className="row-score">{plural(row.count, "contribution")}</span>
    </>
  );
  const flags = { "data-first": row.place === 1 || undefined, "data-mine": mine || undefined, "data-pinned": pinned || undefined, style: { "--i": index } as CSSProperties };
  if (!commits) return <li className="row full" {...flags}>{cells}</li>;
  return (
    <li {...flags}>
      <details>
        <summary className="row">{cells}</summary>
        <ol className="commits">
          {commits.map((commit) => (
            <li key={commit.sha}><time>{commit.time}</time><a href={commit.url}>{commit.message || commit.sha.slice(0, 7)}</a><span>{commit.repo}</span></li>
          ))}
          {row.count > commits.length && <li className="more">{commits.length ? "and " : ""}{plural(row.count - commits.length, commits.length ? "more contribution" : "contribution")}, private or not a public commit</li>}
        </ol>
      </details>
    </li>
  );
}

function History({ period, items }: { period: Exclude<Period, "year">; items: Winner[] }) {
  return (
    <ol className="rows">
      {items.map((winner, i) => (
        <li key={winner.start} className="row past" style={{ "--i": i } as CSSProperties}>
          <Link href={`/leaderboard/${period}/${winner.start}`} prefetch={false}>{periodTitle(period, winner.start)}</Link>
          <span className="past-people">
            {winner.people.slice(0, 3).map((person) => (
              <span key={person.id}><Avatar id={person.id} size={24} /><Link href={`/${person.login}`} prefetch={false}>{person.login}</Link></span>
            ))}
            {winner.people.length > 3 && <span className="row-dim">and {winner.people.length - 3} more</span>}
            {!winner.over && <em>leading</em>}
          </span>
          <span className="row-dim">out of {plural(winner.field, "person", "people")}</span>
          <span className="row-score">{plural(winner.count, "contribution")}</span>
        </li>
      ))}
    </ol>
  );
}
