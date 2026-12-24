import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { GitHubMark } from "@/components/github-mark";
import { Lookup } from "@/components/lookup";
import { Scrub } from "@/components/scrub";
import { Tiles } from "@/components/tiles";
import { currentMember } from "@/lib/auth";
import { number } from "@/lib/dates";
import { currentDay, YEAR } from "@/lib/edition";
import { ranking } from "@/lib/ranking";

const NOTICES: Record<string, string> = {
  cancelled: "Sign-in was cancelled. Nothing was saved.",
  failed: "GitHub sign-in didn’t go through. Try again.",
  setup: "Sign-in isn’t set up on this site yet. The owner needs to add GitHub OAuth keys.",
};

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <section className="scene hero split">
        <div>
          <h1>Your {YEAR} <span>on GitHub.</span></h1>
          <p className="lead">Type a username. Get a short film and a card to share.</p>
          <Lookup />
          <Suspense><Notice searchParams={searchParams} /></Suspense>
        </div>
        <Suspense><Leaders /></Suspense>
      </section>

      <Scrub className="gather" pinned>
        <div className="scene pin">
          <h2>Every day you showed up, <span>in one short film.</span></h2>
          <Tiles />
        </div>
      </Scrub>
    </main>
  );
}

async function Notice({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { signin } = await searchParams;
  const text = typeof signin === "string" ? NOTICES[signin] : undefined;
  return text ? <p className="notice" role="alert">{text}</p> : null;
}

async function Leaders() {
  await connection();
  const [{ items }, me] = await Promise.all([ranking("year", currentDay(), 1, 3), currentMember()]);
  return (
    <aside className="winners" aria-label={`Top of ${YEAR}`}>
      <ol>
        {[0, 1, 2].map((i) => {
          const row = items[i];
          return (
            <li key={i} data-step={i + 1}>
              {i === 0 && <Crown />}
              {row ? (
                <Link href={`/${row.login}`} prefetch={false}>
                  <Avatar id={row.id} size={i === 0 ? 92 : 68} />
                  <strong>{row.login}</strong>
                </Link>
              ) : (
                <a href={me ? "/leaderboard" : "/auth/login"}><span className="vacant" /><strong>Open spot</strong></a>
              )}
              <div>
                <b>{row?.place ?? i + 1}</b>
                {row && <span>{number(row.count)}<small>contributions</small></span>}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="actions">
        <Link className="button quiet" href="/leaderboard">See the leaderboard</Link>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        {!me && <a className="button quiet" href="/auth/login"><GitHubMark size={16} /> Join</a>}
      </p>
    </aside>
  );
}

function Crown() {
  return (
    <svg className="crown" viewBox="0 0 48 34" width="46" height="33" aria-hidden="true">
      <path d="M5 30 1.5 9.5a2 2 0 0 1 3.2-1.9L14 15 22.300 2.400a2 2 0 0 1 3.400 0L34 15l9.300-7.400a2 2 0 0 1 3.200 1.900L43 30a3 3 0 0 1-3 2.500H8A3 3 0 0 1 5 30Z" />
    </svg>
  );
}
