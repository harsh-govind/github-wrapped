import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Frame } from "@/components/frame";
import { decodeCard } from "@/lib/card";
import { longDate, number, plural } from "@/lib/dates";
import { loadYear } from "@/lib/year";

export const metadata: Metadata = { title: "Check a card", robots: { index: false } };

export default function VerifyPage({ params }: PageProps<"/v/[code]">) {
  return (
    <main className="rails">
      <section className="hero"><Suspense fallback={<p className="lead">Checking the card</p>}><Result params={params} /></Suspense></section>
    </main>
  );
}

async function Result({ params }: Pick<PageProps<"/v/[code]">, "params">) {
  await connection();
  const card = await decodeCard(decodeURIComponent((await params).code));
  if (!card) {
    return (
      <>
        <h1>This card isn’t real</h1>
        <p className="lead">Its code was changed, or it wasn’t made here. Don’t trust the numbers on it.</p>
        <p><Link className="button" href="/">Make a real one</Link></p>
      </>
    );
  }
  const live = await loadYear(card.login);
  const now = live.ok && live.data.year === card.year ? live.data : null;
  const rows: [string, string, string | null][] = [
    ["Contributions", number(card.total), now && number(now.stats.total)],
    ["Active days", number(card.activeDays), now && number(now.stats.activeDays)],
    ["Longest streak", plural(card.streak, "day"), now && plural(now.stats.streak?.days ?? 0, "day")],
    ["Best day", number(card.best), now && number(now.stats.busiestDay?.count ?? 0)],
  ];
  const login = now?.profile.login ?? card.login;
  return (
    <>
      <h1>This card is <em>real</em></h1>
      <p className="lead">{login}’s {card.year}, made here on {longDate(card.issued)}, {card.issued.slice(0, 4)}.</p>
      <Frame>
        <table className="proof">
          <thead><tr><th scope="col"><span className="sr-only">Measure</span></th><th scope="col">On the card</th><th scope="col">On GitHub now</th></tr></thead>
          <tbody>
            {rows.map(([label, then, current]) => (
              <tr key={label}><th scope="row">{label}</th><td>{then}</td><td>{current ?? "Not available"}</td></tr>
            ))}
          </tbody>
        </table>
      </Frame>
      <p><Link className="button" href={`/${login}`}>Watch the full recap</Link></p>
    </>
  );
}
