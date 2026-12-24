import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { GitHubMark } from "@/components/github-mark";
import { Lookup } from "@/components/lookup";
import { Scrub } from "@/components/scrub";
import { Tiles } from "@/components/tiles";
import { currentMember } from "@/lib/auth";
import { plural } from "@/lib/dates";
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
    <aside className="top">
      <h2>Top of {YEAR}</h2>
      {items.length === 0 ? <p className="empty">Nobody has joined yet. The first place is open.</p> : (
        <ol>
          {items.map((row) => (
            <li key={row.id} data-first={row.place === 1 || undefined}>
              <span className="row-place">{row.place}</span>
              <Avatar id={row.id} size={36} />
              <span>
                <Link href={`/${row.login}`} prefetch={false}>{row.login}</Link>
                <small>{plural(row.count, "contribution")}</small>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="actions">
        <Link className="button quiet" href="/leaderboard">See the leaderboard</Link>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        {!me && <a className="button quiet" href="/auth/login"><GitHubMark size={16} /> Join</a>}
      </p>
    </aside>
  );
}
