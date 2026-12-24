import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { GitHubMark } from "@/components/github-mark";
import { Pager } from "@/components/pager";
import { Refresher } from "@/components/refresher";
import { currentMember } from "@/lib/auth";
import { WEEKDAYS, addDays, addMonths, daysInMonth, isDay, longMonth, number, plural, weekday } from "@/lib/dates";
import { currentDay, FIRST_DAY, LAST_DAY, YEAR } from "@/lib/edition";
import { PERIODS, isPeriod, periodTitle, span, step, type Period } from "@/lib/periods";
import { dayCommits, latestDay, ranking, winners, type DayCommit, type Person, type Row, type Winner } from "@/lib/ranking";
import { isLoading, syncAll } from "@/lib/sync";

type Props = PageProps<"/leaderboard/[[...slug]]">;

const TABS: Record<Period, string> = { day: "Day", week: "Week", month: "Month", year: `All of ${YEAR}` };
const PAST: Record<Exclude<Period, "year">, string> = { day: "Every day’s winner", week: "Every week’s winner", month: "Every month’s winner" };

export const metadata: Metadata = {
  title: "Leaderboard",
  description: `Who made the most public commits each day, week and month of ${YEAR}.`,
};

export default function LeaderboardPage(props: Props) {
  return (
    <main className="rails board">
      <header className="board-title">
        <h1>Leaderboard</h1>
        <p>The most public commits in {YEAR} wins. Everyone here signed in with GitHub to compete.</p>
      </header>
      <Suspense fallback={<p className="empty" role="status">Loading the leaderboard</p>}><Board {...props} /></Suspense>
    </main>
  );
}

const pageOf = (value: string | string[] | undefined) => Math.max(1, Math.floor(Number(value)) || 1);

async function Board({ params, searchParams }: Props) {
  await connection();
  const [{ slug = [] }, query] = await Promise.all([params, searchParams]);
  const [period = "day", asked] = slug;
  if (slug.length > 2 || !isPeriod(period) || (asked !== undefined && !isDay(asked))) notFound();

  const today = currentDay();
  const date = asked ?? (period === "day" ? await latestDay() : today);
  // Tomorrow has already begun for people east of UTC.
  if (date > addDays(today, 1) || date < FIRST_DAY || date > LAST_DAY) notFound();

  const me = await currentMember();
  const page = pageOf(query.page);
  const past = pageOf(query.past);
  const { from, to } = span(period, date);
  after(() => syncAll(from));

  const [board, history, waiting] = await Promise.all([
    ranking(period, date, page, period === "day" ? 10 : 25, me?.id),
    period === "year" ? null : winners(period, past, 10),
    me ? isLoading(me.id, from) : false,
  ]);
  const base = asked ? `/leaderboard/${period}/${asked}` : `/leaderboard/${period}`;
  const link = (next: { page?: number; past?: number }) => {
    const values = { page: next.page ?? page, past: next.past ?? past };
    const text = new URLSearchParams(Object.entries(values).filter(([, n]) => n > 1).map(([k, n]) => [k, String(n)])).toString();
    return text ? `${base}?${text}` : base;
  };
  const earlier = step(period, date, -1);
  const later = step(period, date, 1);
  const list = <Ranking period={period} date={date} board={board} me={me} waiting={waiting} pager={<Pager label="Ranking pages" page={board.page} pages={board.pages} href={(p) => link({ page: p })} />} />;

  return (
    <>
      <nav className="tabs" aria-label="Period">
        {PERIODS.map((p) => (
          <Link key={p} href={p === "day" ? "/leaderboard" : `/leaderboard/${p}`} aria-current={p === period ? "page" : undefined}>{TABS[p]}</Link>
        ))}
      </nav>

      <div className="stepper">
        <h2>{periodTitle(period, date)}</h2>
        {period !== "year" && (
          <span>
            {earlier ? <Link href={`/leaderboard/${period}/${earlier}`} scroll={false}>Previous</Link> : <span>Previous</span>}
            {later && later <= today ? <Link href={`/leaderboard/${period}/${later}`} scroll={false}>Next</Link> : <span>Next</span>}
          </span>
        )}
      </div>

      {period === "day" ? (
        <div className="day">
          <Calendar date={date} today={today} />
          <div>{list}</div>
        </div>
      ) : list}

      {history && period !== "year" && (
        <section className="block">
          <div className="block-head"><h2>{PAST[period]}</h2>{history.total > 0 && <p>{plural(history.total, period)} so far</p>}</div>
          {history.total === 0 ? <p className="empty">No winners yet.</p> : <History period={period} items={history.items} />}
          <Pager label="Winner pages" page={history.page} pages={history.pages} href={(p) => link({ past: p })} />
        </section>
      )}
      <p className="fine">
        Counts public commits on default branches, on each author’s local date: your own repositories, your public
        organizations and projects you send pull requests to. A tie shares the win. A result is final 12 hours after
        midnight UTC. {to > today ? `${period === "year" ? YEAR : `This ${period}`} is still running.` : ""}
      </p>
    </>
  );
}

type RankingProps = {
  period: Period; date: string; me: Person | null; waiting: boolean; pager: ReactNode;
  board: Awaited<ReturnType<typeof ranking>>;
};

async function Ranking({ period, date, board, me, waiting, pager }: RankingProps) {
  const pinned = board.me && !board.items.includes(board.me) ? board.me : null;
  const rows = pinned ? [...board.items, pinned] : board.items;
  const commits = period === "day" ? await dayCommits(date, rows.map((row) => row.id), 20) : null;
  return (
    <>
      {waiting && <p className="notice" role="status">Fetching your commits from GitHub. This page updates by itself.<Refresher /></p>}
      {board.total === 0 ? (
        <p className="empty">
          No commits {period === "year" ? "yet" : "here"}.{" "}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          {!me && <><a href="/auth/login">Sign in</a> to be the first.</>}
        </p>
      ) : (
        <ol className="rows">
          {rows.map((row) => (
            <Place key={row.id} row={row} mine={row.id === me?.id} pinned={row === pinned} period={period} commits={commits?.get(row.id)} />
          ))}
        </ol>
      )}
      {pager}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      {!me && board.total > 0 && <p className="sign-in"><a className="button quiet" href="/auth/login"><GitHubMark /> Sign in to join</a></p>}
    </>
  );
}

type PlaceProps = { row: Row; mine: boolean; pinned: boolean; period: Period; commits?: DayCommit[] };

function Place({ row, mine, pinned, period, commits }: PlaceProps) {
  const peak = Math.max(1, ...row.shape);
  const cells = (
    <>
      <span className="row-place">{number(row.place)}</span>
      <Avatar id={row.id} size={36} />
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
      <span className="row-score">{plural(row.commits, "commit")}</span>
    </>
  );
  const flags = { "data-first": row.place === 1 || undefined, "data-mine": mine || undefined, "data-pinned": pinned || undefined };
  if (!commits) return <li className="row full" {...flags}>{cells}</li>;
  return (
    <li {...flags}>
      <details>
        <summary className="row">{cells}</summary>
        <ol className="commits">
          {commits.map((commit) => (
            <li key={commit.sha}><time>{commit.time}</time><a href={commit.url}>{commit.message || commit.sha.slice(0, 7)}</a><span>{commit.repo}</span></li>
          ))}
          {row.commits > commits.length && <li className="more">and {number(row.commits - commits.length)} more</li>}
        </ol>
      </details>
    </li>
  );
}

/** A month at a glance: who won each day, and by how many. */
async function Calendar({ date, today }: { date: string; today: string }) {
  const month = date.slice(0, 7);
  const { items } = await winners("day", 1, 31, span("month", date));
  const byDay = new Map(items.map((winner) => [winner.start, winner]));
  const before = addMonths(month, -1);
  const next = addMonths(month, 1);
  const lastOf = (m: string) => { const end = `${m}-${daysInMonth(m)}`; return end > today ? today : end; };
  return (
    <section className="calendar" aria-label="Daily winners">
      <div className="calendar-head">
        <h3>{longMonth(date)}</h3>
        <span>
          {before >= FIRST_DAY.slice(0, 7) ? <Link href={`/leaderboard/day/${lastOf(before)}`} scroll={false} aria-label="Previous month">←</Link> : <span aria-hidden="true">←</span>}
          {next <= today.slice(0, 7) ? <Link href={`/leaderboard/day/${lastOf(next)}`} scroll={false} aria-label="Next month">→</Link> : <span aria-hidden="true">→</span>}
        </span>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map((label) => <span key={label} aria-hidden="true">{label}</span>)}
        {Array.from({ length: daysInMonth(month) }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, "0")}`;
          const winner = byDay.get(day);
          const style = i === 0 ? { gridColumnStart: weekday(day) + 1 } : undefined;
          if (day > today && !winner) return <span key={day} className="cell" data-future style={style}>{i + 1}</span>;
          const names = winner?.people.map((person) => person.login).join(" and ");
          return (
            <Link
              key={day} href={`/leaderboard/day/${day}`} scroll={false} prefetch={false} className="cell" style={style}
              aria-current={day === date ? "date" : undefined}
              aria-label={`${periodTitle("day", day)}: ${winner ? `${names}, ${plural(winner.commits, "commit")}` : "no commits"}`}
            >
              <span>{i + 1}</span>
              {winner && (
                <>
                  <span className="faces">{winner.people.slice(0, 2).map((person) => <Avatar key={person.id} id={person.id} size={32} />)}</span>
                  <span className="cell-name">{winner.people.length > 2 ? `${winner.people.length} tied` : names}</span>
                  <b>{number(winner.commits)}</b>
                </>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function History({ period, items }: { period: Exclude<Period, "year">; items: Winner[] }) {
  return (
    <ol className="rows">
      {items.map((winner) => (
        <li key={winner.start} className="row past">
          <Link href={`/leaderboard/${period}/${winner.start}`} prefetch={false}>{periodTitle(period, winner.start)}</Link>
          <span className="past-people">
            {winner.people.slice(0, 3).map((person) => (
              <span key={person.id}><Avatar id={person.id} size={28} /><Link href={`/${person.login}`} prefetch={false}>{person.login}</Link></span>
            ))}
            {winner.people.length > 3 && <span className="row-dim">and {winner.people.length - 3} more</span>}
            {!winner.over && <em>leading</em>}
          </span>
          <span className="row-dim">out of {plural(winner.field, "person", "people")}</span>
          <span className="row-score">{plural(winner.commits, "commit")}</span>
        </li>
      ))}
    </ol>
  );
}
