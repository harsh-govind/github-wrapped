import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense, type CSSProperties } from "react";
import { Avatar } from "@/components/common/avatar";
import { Calendar } from "@/components/leaderboard/calendar";
import { GuestPlace } from "@/components/guest/guest-place";
import { JsonLd } from "@/components/seo/json-ld";
import { boardSchema } from "@/lib/seo/schema";
import { Pager } from "@/components/common/pager";
import { Refresher } from "@/components/common/refresher";
import { Scrub } from "@/components/common/scrub";
import { currentMember } from "@/lib/auth/session";
import { addDays, isDay, longDate, number, plural } from "@/lib/utils/dates";
import { currentDay, yearOf, yearSpan } from "@/lib/utils/edition";
import { isPeriod, periodTitle, span, step } from "@/lib/leaderboard/periods";
import {
  boardVersion,
  cachedRanking,
  cachedWinners,
} from "@/lib/leaderboard/cached";
import { dayCommits, latestDay } from "@/lib/leaderboard/data";
import {
  isLoading,
  missingFrom,
  syncAll,
  syncPast,
} from "@/lib/leaderboard/sync";
import {
  ANALYTICS_EVENTS,
  HISTORY_TITLES,
  PERIOD_LABELS,
  PERIODS,
  SHARE_IMAGE_PATH,
  YEAR,
  YEARS,
} from "@/constants";
import type {
  HistoryProps,
  LeaderboardPageProps,
  Period,
  Place,
  PlaceProps,
  RankingProps,
} from "@/types";
import { TrackView } from "@/components/analytics/track-view";

export async function generateMetadata({
  params,
}: LeaderboardPageProps): Promise<Metadata> {
  const { slug = [] } = await params;
  const year = YEARS.find((value) => String(value) === slug[0]) ?? YEAR;
  const isWholeYear = slug.length === 0 || String(year) === slug[0];
  const path = year === YEAR ? "/leaderboard" : `/leaderboard/${year}`;
  const title = `GitHub leaderboard ${year}: most contributions`;
  const description = `Who made the most GitHub contributions in ${year}. See the ranking by year, month, week and day, with a calendar of daily winners.`;
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: isWholeYear ? undefined : { index: false, follow: true },
    openGraph: { title, description, url: path, images: [SHARE_IMAGE_PATH] },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SHARE_IMAGE_PATH],
    },
  };
}

export default function LeaderboardPage(props: LeaderboardPageProps) {
  return (
    <main className="board">
      <Suspense
        fallback={
          <p className="scene empty" role="status">
            Loading the leaderboard
          </p>
        }
      >
        <Board {...props} />
      </Suspense>
    </main>
  );
}

const pageOf = (value: string | string[] | undefined) =>
  Math.max(1, Math.floor(Number(value)) || 1);

async function Board({ params, searchParams }: LeaderboardPageProps) {
  await connection();
  const [{ slug = [] }, query] = await Promise.all([params, searchParams]);
  const today = currentDay();
  const wholeYear =
    slug.length === 1 && YEARS.some((year) => String(year) === slug[0]);
  const [period = "year", asked] = wholeYear
    ? ["year", yearSpan(Number(slug[0])).to]
    : slug;
  if (
    slug.length > 2 ||
    !isPeriod(period) ||
    (asked !== undefined && !isDay(asked))
  )
    notFound();

  const date =
    asked ?? (period === "day" ? await latestDay(YEAR, today) : today);
  const year = yearOf(date);
  if (
    !YEARS.includes(year) ||
    (date > addDays(today, 1) && !(wholeYear && year === YEAR))
  )
    notFound();

  const me = await currentMember();
  const page = pageOf(query.page);
  const past = pageOf(query.past);
  const { from } = span(period, date);
  after(() => (year === YEAR ? syncAll(from) : syncPast(year)));

  const version = await boardVersion();
  const [board, history, waiting, missing, daily] = await Promise.all([
    cachedRanking(version, period, date, page, 10, me?.id),
    period === "year" ? null : cachedWinners(version, period, past, 7, year),
    me ? isLoading(me.id) : false,
    missingFrom(year),
    cachedWinners(version, "day", 1, 366, year),
  ]);
  const base = wholeYear
    ? `/leaderboard/${year}`
    : asked
      ? `/leaderboard/${period}/${asked}`
      : `/leaderboard/${period}`;
  const link = (next: { page?: number; past?: number }) => {
    const values = Object.entries({ page, past, ...next })
      .filter(([, n]) => n > 1)
      .map(([key, n]) => [key, String(n)]);
    return values.length ? `${base}?${new URLSearchParams(values)}` : base;
  };
  const byDay = Object.fromEntries(
    daily.items
      .filter(({ people }) => people.length > 0)
      .map(({ start, people, count }) => [
        start,
        {
          id: people[0].id,
          names: people.map(({ login }) => login).join(" and "),
          count,
        },
      ]),
  );
  const earlier = step(period, date, -1);
  const later = step(period, date, 1);
  const tab = (p: Period) => {
    if (p === "year")
      return year === YEAR ? "/leaderboard" : `/leaderboard/${year}`;
    return year === YEAR
      ? `/leaderboard/${p}`
      : `/leaderboard/${p}/${yearSpan(year).to}`;
  };
  const list = (
    <Ranking
      missing={missing}
      period={period}
      date={date}
      board={board}
      me={me}
      waiting={waiting}
      pager={
        <Pager
          label="Ranking pages"
          page={board.page}
          pages={board.pages}
          href={(p) => link({ page: p })}
        />
      }
    />
  );
  const of = year === YEAR ? "" : `, ${year}`;
  const when = {
    year: `in ${year}`,
    month: `in ${periodTitle("month", date)}${of.replace(",", "")}`,
    week: `${periodTitle("week", date)}${of}`,
    day: `on ${longDate(date)}${of}`,
  }[period];

  return (
    <>
      <header className="scene board-top">
        <h1>
          Who shipped <span>the most {when}.</span>
        </h1>
        <Calendar
          key={date}
          winners={byDay}
          date={date}
          today={today}
          picked={period === "day"}
        />
        <div className="board-bar">
          <nav aria-label="Period">
            {PERIODS.toReversed().map((p) => (
              <Link
                key={p}
                href={tab(p)}
                aria-current={p === period ? "page" : undefined}
              >
                {PERIOD_LABELS[p]}
              </Link>
            ))}
          </nav>
          {period !== "year" && (
            <span className="steps">
              {earlier ? (
                <Link
                  href={`/leaderboard/${period}/${earlier}`}
                  scroll={false}
                  aria-label="Previous"
                >
                  ←
                </Link>
              ) : (
                <span aria-hidden="true">←</span>
              )}
              {later && later <= today ? (
                <Link
                  href={`/leaderboard/${period}/${later}`}
                  scroll={false}
                  aria-label="Next"
                >
                  →
                </Link>
              ) : (
                <span aria-hidden="true">→</span>
              )}
            </span>
          )}
          <nav className="years" aria-label="Year">
            {YEARS.map((y) => (
              <Link
                key={y}
                href={y === YEAR ? "/leaderboard" : `/leaderboard/${y}`}
                aria-current={y === year ? "page" : undefined}
              >
                {y}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <TrackView
        event={ANALYTICS_EVENTS.leaderboardOpened}
        properties={{
          period,
          date,
          year,
          page: board.page,
          people: board.total,
        }}
      />
      <JsonLd data={boardSchema(year, board.items)} />
      <section className="scene ranks">
        {!me && <GuestPlace period={period} date={date} />}
        {list}
      </section>

      {history && period !== "year" && history.total > 0 && (
        <Scrub className="scene part ranks">
          <h2>{HISTORY_TITLES[period]}</h2>
          <History period={period} items={history.items} />
          <Pager
            label="Winner pages"
            page={history.page}
            pages={history.pages}
            href={(p) => link({ past: p })}
          />
        </Scrub>
      )}
    </>
  );
}

async function Ranking({
  period,
  date,
  board,
  me,
  waiting,
  missing,
  pager,
}: RankingProps) {
  const pinned =
    board.me && !board.items.some(({ id }) => id === board.me?.id)
      ? board.me
      : null;
  const rows = pinned ? [...board.items, pinned] : board.items;
  const commits =
    period === "day"
      ? await dayCommits(
          date,
          rows.map((row) => row.id),
          20,
        )
      : null;
  return (
    <>
      {waiting && (
        <p className="notice" role="status">
          Fetching your contributions from GitHub. This page updates by itself.
          <Refresher />
        </p>
      )}
      {!waiting && missing > 0 && (
        <p className="notice" role="status">
          Still fetching this year for {plural(missing, "person", "people")}.
          This page updates by itself.
          <Refresher />
        </p>
      )}
      {board.total === 0 ? (
        <p className="empty">
          No contributions {period === "year" ? "yet" : "here"}.
        </p>
      ) : (
        <ol className="rows">
          {rows.map((row, i) => (
            <Place
              key={row.id}
              row={row}
              index={i}
              mine={row.id === me?.id}
              pinned={row === pinned}
              period={period}
              commits={commits?.get(row.id)}
            />
          ))}
        </ol>
      )}
      {pager}
      <p className="board-foot">
        <Link className="button quiet" href="/#profile">
          Add someone
        </Link>
        <span>
          Everyone looked up here is listed, by GitHub contributions.{" "}
          <Link href="/policy#counting">How it counts</Link>
        </span>
      </p>
    </>
  );
}

function Place({ row, index, mine, pinned, period, commits }: PlaceProps) {
  const peak = Math.max(1, ...row.shape);
  const cells = (
    <>
      <span className="row-place">{number(row.place)}</span>
      <Avatar id={row.id} size={32} />
      <span className="row-name">
        <Link href={`/${row.login}`} prefetch={false}>
          {row.login}
        </Link>
        {mine && <em>you</em>}
      </span>
      {period !== "day" && (
        <>
          <span className="row-shape" aria-hidden="true">
            {row.shape.map((n, i) => (
              <i
                key={i}
                style={{ height: `${n ? Math.max(8, (n / peak) * 100) : 0}%` }}
              />
            ))}
          </span>
          <span className="row-dim">
            {plural(row.activeDays, "active day")}
          </span>
          <span className="row-dim">{plural(row.daysWon, "day")} won</span>
        </>
      )}
      <span className="row-score">{plural(row.count, "contribution")}</span>
    </>
  );
  const flags = {
    "data-first": row.place === 1 || undefined,
    "data-mine": mine || undefined,
    "data-pinned": pinned || undefined,
    style: { "--i": index } as CSSProperties,
  };
  if (!commits)
    return (
      <li className="row full" {...flags}>
        {cells}
      </li>
    );
  return (
    <li {...flags}>
      <details>
        <summary className="row">{cells}</summary>
        <ol className="commits">
          {commits.map((commit) => (
            <li key={commit.sha}>
              <time>{commit.time}</time>
              <a href={commit.url}>
                {commit.message || commit.sha.slice(0, 7)}
              </a>
              <span>{commit.repo}</span>
            </li>
          ))}
          {row.count > commits.length && (
            <li className="more">
              {commits.length ? "and " : ""}
              {plural(
                row.count - commits.length,
                commits.length ? "more contribution" : "contribution",
              )}
              , private or not a public commit
            </li>
          )}
        </ol>
      </details>
    </li>
  );
}

function History({ period, items }: HistoryProps) {
  return (
    <ol className="rows">
      {items.map((winner, i) => (
        <li
          key={winner.start}
          className="row past"
          style={{ "--i": i } as CSSProperties}
        >
          <Link
            href={`/leaderboard/${period}/${winner.start}`}
            prefetch={false}
          >
            {periodTitle(period, winner.start)}
          </Link>
          <span className="past-people">
            {winner.people.slice(0, 3).map((person) => (
              <span key={person.id}>
                <Avatar id={person.id} size={24} />
                <Link href={`/${person.login}`} prefetch={false}>
                  {person.login}
                </Link>
              </span>
            ))}
            {winner.people.length > 3 && (
              <span className="row-dim">
                and {winner.people.length - 3} more
              </span>
            )}
            {!winner.over && <em>leading</em>}
          </span>
          <span className="row-dim">
            out of {plural(winner.field, "person", "people")}
          </span>
          <span className="row-score">
            {plural(winner.count, "contribution")}
          </span>
        </li>
      ))}
    </ol>
  );
}
