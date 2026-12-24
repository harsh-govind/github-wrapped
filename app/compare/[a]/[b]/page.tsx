import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { after } from "next/server";
import type { CSSProperties } from "react";
import { CompareForm } from "@/components/compare-form";
import { Race } from "@/components/race";
import { Scrub } from "@/components/scrub";
import { Share } from "@/components/share";
import { runningTotal, verdict, type Round } from "@/lib/compare";
import { number } from "@/lib/dates";
import { FIRST_DAY, YEAR } from "@/lib/edition";
import { recordPerson, syncPast } from "@/lib/sync";
import { loadVersus } from "@/lib/versus";
import type { Year } from "@/lib/year";

type Props = PageProps<"/compare/[a]/[b]">;

const REASONS = {
  missing: "GitHub has nobody by that name. Check the spelling and try again.",
  organization: "That’s an organization, and those don’t have a contribution history. Try one of its people.",
  limited: "GitHub is limiting requests from this site. Wait a minute, then try again.",
  failed: "Something went wrong while reading that profile. Try again in a moment.",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { a, b } = await params;
  const result = await loadVersus(a, b);
  if (!result.ok) return { title: "Not found", robots: { index: false } };
  const [left, right] = [result.a.profile.login, result.b.profile.login];
  const title = `${left} vs ${right}`;
  const description = `${verdict(left, right, result.rounds)}. ${number(result.a.stats.total)} and ${number(result.b.stats.total)} contributions in ${YEAR}.`;
  const images = [{ url: `/compare/${left}/${right}/card`, width: 1600, height: 900, alt: title }];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default async function VersusPage({ params }: Props) {
  const { a, b } = await params;
  const result = await loadVersus(a, b);
  if (!result.ok) {
    return (
      <main>
        <section className="scene hero">
          <h1>Couldn’t load <span>{decodeURIComponent(result.failed).slice(0, 39)}.</span></h1>
          <p className="lead">{REASONS[result.reason]}</p>
          <CompareForm a={decodeURIComponent(a).slice(0, 39)} b={decodeURIComponent(b).slice(0, 39)} />
        </section>
      </main>
    );
  }

  const people = [result.a, result.b];
  after(async () => {
    for (const { profile: { id, login, name, kind }, days } of people) {
      if (id !== null && kind === "User") await recordPerson({ id, login, name }, days);
    }
    await syncPast();
  });
  const [left, right] = people.map(({ profile }) => profile.login);
  const page = `/compare/${left}/${right}`;
  const outcome = verdict(left, right, result.rounds);
  const runner = ({ profile, days }: Year) => ({ login: profile.login, totals: runningTotal(days) });

  return (
    <main className="versus-page">
      <section className="scene versus-top">
        <h1>{left} <span>vs {right}.</span></h1>
        <p className="lead">{outcome}.</p>
      </section>

      <Scrub className="scene">
        <div className="sides">
          {people.map(({ profile }, i) => (
            <Link key={i} href={`/${profile.login}`} prefetch={false} data-side={i ? "b" : "a"}>
              <Image className="avatar" src={profile.avatar} width={72} height={72} alt="" unoptimized />
              <strong>{profile.login}</strong>
            </Link>
          ))}
        </div>
        <dl className="rounds">{result.rounds.map((round, i) => <RoundRow key={round.label} round={round} index={i} />)}</dl>
      </Scrub>

      <Scrub className="scene part race-scene">
        <h2>Who was ahead, <span>and when.</span></h2>
        <Race a={runner(result.a)} b={runner(result.b)} year={YEAR} first={FIRST_DAY} />
      </Scrub>

      <Scrub id="card" className="scene card-scene part">
        <h2>Settle it <span>in public.</span></h2>
        <Share wideOnly card={`${page}/card`} page={page} filename={`${left}-vs-${right}-${YEAR}.png`} text={`${left} vs ${right} on GitHub in ${YEAR}.\n\n${outcome}.`} />
      </Scrub>

      <Scrub className="scene part">
        <h2>Go again.</h2>
        <CompareForm a={left} />
      </Scrub>
    </main>
  );
}

function RoundRow({ round: { label, a, b }, index }: { round: Round; index: number }) {
  const peak = Math.max(1, a, b);
  const side = (value: number, other: number, name: "a" | "b") => (
    <dd data-side={name} data-won={value > other || undefined}>
      <b>{number(value)}</b>
      <i style={{ "--to": value / peak } as CSSProperties} />
    </dd>
  );
  return (
    <div style={{ "--i": index } as CSSProperties}>
      <dt>{label}</dt>
      {side(a, b, "a")}
      {side(b, a, "b")}
    </div>
  );
}
