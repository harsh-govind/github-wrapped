import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { Copy } from "@/components/copy";
import { Frame } from "@/components/frame";
import { Lookup } from "@/components/lookup";
import { plural } from "@/lib/dates";
import { currentDay, YEAR } from "@/lib/edition";
import { periodTitle } from "@/lib/periods";
import { ranking } from "@/lib/ranking";
import { siteUrl } from "@/lib/site";

const NOTICES: Record<string, string> = {
  cancelled: "Sign-in was cancelled. Nothing was saved.",
  failed: "GitHub sign-in didn’t go through. Try again.",
  setup: "Sign-in isn’t set up on this site yet. The owner needs to add GitHub OAuth keys.",
};

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="rails">
      <section className="hero">
        <Suspense><Notice searchParams={searchParams} /></Suspense>
        <h1>Watch your <em>{YEAR}</em> on GitHub</h1>
        <p className="lead">Type a username. Get a short film, your milestones, badges and a card made for X.</p>
        <Frame><Lookup /></Frame>
        <p className="divider"><span>or from your terminal</span></p>
        <Suspense fallback={<div className="command" />}><Command /></Suspense>
      </section>
      <Suspense><Leaders /></Suspense>
    </main>
  );
}

async function Notice({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { signin } = await searchParams;
  const text = typeof signin === "string" ? NOTICES[signin] : undefined;
  return text ? <p className="notice" role="alert">{text}</p> : null;
}

async function Command() {
  const url = await siteUrl();
  // Without a scheme curl starts on http, so it has to be told to follow the redirect to https.
  const command = `curl ${url.startsWith("https:") ? "-L " : ""}${url.replace(/^https?:\/\//, "")}/`;
  return <div className="command"><code>{command}<b>torvalds</b></code><Copy text={`${command}torvalds`} /></div>;
}

async function Leaders() {
  await connection();
  const month = currentDay();
  const { items, total } = await ranking("month", month, 1, 5);
  return (
    <section className="block">
      <div className="block-head">
        <h2>Leading {periodTitle("month", month)}</h2>
        <Link href="/leaderboard">See the leaderboard</Link>
      </div>
      {total === 0 ? (
        <p className="empty">Nobody has joined yet. Sign in and the first place is yours.</p>
      ) : (
        <ol className="rows">
          {items.map((row) => (
            <li key={row.id} className="row">
              <span className="row-place">{row.place}</span>
              <Avatar id={row.id} size={36} />
              <Link href={`/${row.login}`} prefetch={false}>{row.login}</Link>
              <span className="row-dim">{plural(row.daysWon, "day")} won</span>
              <span className="row-score">{plural(row.commits, "commit")}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
