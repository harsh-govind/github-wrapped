import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { Frame } from "@/components/frame";
import { GitHubMark } from "@/components/github-mark";
import { Lookup } from "@/components/lookup";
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
    <main className="rails home">
      <section>
        <Suspense><Notice searchParams={searchParams} /></Suspense>
        <h1>Your <em>{YEAR}</em> on GitHub</h1>
        <p className="lead">Type a username. Get a short film and a card to share.</p>
        <Frame><Lookup /></Frame>
      </section>
      <section>
        <div className="block-head"><h2>{YEAR} leaderboard</h2><Link href="/leaderboard">See all</Link></div>
        <Suspense fallback={<p className="empty" role="status">Loading</p>}><Leaders /></Suspense>
      </section>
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
  const [{ items, total }, me] = await Promise.all([ranking("year", currentDay(), 1, 5), currentMember()]);
  return (
    <>
      {total === 0 ? <p className="empty">Nobody has joined yet. The first place is open.</p> : (
        <ol className="rows">
          {items.map((row) => (
            <li key={row.id} className="row" data-first={row.place === 1 || undefined}>
              <span className="row-place">{row.place}</span>
              <Avatar id={row.id} size={26} />
              <Link href={`/${row.login}`} prefetch={false}>{row.login}</Link>
              <span className="row-score">{plural(row.commits, "commit")}</span>
            </li>
          ))}
        </ol>
      )}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      {!me && <p className="sign-in"><a className="button quiet" href="/auth/login"><GitHubMark size={16} /> Sign in to compete</a></p>}
    </>
  );
}
