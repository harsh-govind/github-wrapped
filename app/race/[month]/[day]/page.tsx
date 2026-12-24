import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { RaceSkeleton } from "@/components/race-board";
import { SiteHeader } from "@/components/site-header";
import { getBoard, readDay, thisMonth, type DayCommit } from "@/lib/board";
import { fullDate, isDay, longDate, longMonth, plural } from "@/lib/dates";
import { places } from "@/lib/race";

type Props = PageProps<"/race/[month]/[day]">;
const SHOWN = 10;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { month, day } = await params;
  const date = `${month}-${day}`;
  return isDay(date) ? { title: `${longDate(date)}, ${month.slice(0, 4)}: every commit` } : {};
}

export default function DayPage({ params }: Props) {
  return (
    <main>
      <div className="plain-top"><SiteHeader /></div>
      <Suspense fallback={<RaceSkeleton />}><Day params={params} /></Suspense>
    </main>
  );
}

async function Day({ params }: Pick<Props, "params">) {
  await connection();
  const { month, day } = await params;
  const date = `${month}-${day}`;
  if (!isDay(date) || month > thisMonth()) notFound();

  const [board, commits] = await Promise.all([getBoard(month), readDay(date)]);
  const race = board.days.find((d) => d.date === date);
  if (!race) notFound();
  const order = places(race.counts, board.racers).filter((place) => place.count > 0);
  const total = order.reduce((sum, place) => sum + place.count, 0);
  const login = (id: number) => board.racers.find((racer) => racer.id === id)!.login;
  const podium = [order[1], order[0], order[2]].filter(Boolean);

  return (
    <>
      <section className="day-hero">
        <div>
          <Link href={`/race/${month}`} prefetch={false}>{longMonth(date)} calendar</Link>
          <h1>{fullDate(date)}</h1>
          <p>
            {total === 0
              ? "Nobody in the race committed on this day."
              : `${plural(total, "commit")} from ${plural(order.length, "person", "people")}. ${race.over ? "Final result." : "The day isn’t over yet."}`}
          </p>
        </div>
        {podium.length > 0 && (
          <ol className="podium" aria-label="Podium">
            {podium.map(({ id, count, rank }) => (
              <li key={id} data-rank={rank}>
                <Avatar id={id} size={72} leader={rank === 1} />
                <span className="podium-stone">
                  <span>{rank}</span>
                  <b>{plural(count, "commit")}</b>
                </span>
                <span className="podium-name">{login(id)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="day-list">
        {order.map(({ id, count, rank }) => {
          const list = commits.get(id) ?? [];
          return (
            <section key={id} aria-labelledby={`member-${id}`}>
              <header>
                <span className="standing-rank">{rank}</span>
                <Avatar id={id} size={52} leader={rank === 1} />
                <h2 id={`member-${id}`}><Link href={`/${login(id)}/${month.slice(0, 4)}`} prefetch={false}>{login(id)}</Link></h2>
                <b>{plural(count, "commit")}</b>
              </header>
              <Clock commits={list} />
              <Commits commits={list.slice(0, SHOWN)} />
              {list.length > SHOWN && (
                <details>
                  <summary>Show {list.length - SHOWN} more</summary>
                  <Commits commits={list.slice(SHOWN)} />
                </details>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

/** One tick per commit across the 24 hours of the day. */
function Clock({ commits }: { commits: DayCommit[] }) {
  return (
    <div className="clock" aria-hidden="true">
      <div>
        {commits.map(({ sha, time }) => {
          const [hours, minutes] = time.split(":").map(Number);
          return <i key={sha} style={{ left: `${((hours * 60 + minutes) / 1440) * 100}%` }} />;
        })}
      </div>
      <p><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></p>
    </div>
  );
}

function Commits({ commits }: { commits: DayCommit[] }) {
  return (
    <ol className="commits">
      {commits.map(({ sha, time, repo, message, url }) => (
        <li key={sha}>
          <time>{time}</time>
          <a href={url}>{message || sha.slice(0, 7)}</a>
          <span>{repo}</span>
        </li>
      ))}
    </ol>
  );
}
