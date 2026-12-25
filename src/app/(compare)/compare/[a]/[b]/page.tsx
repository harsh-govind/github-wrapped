import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { after } from "next/server";
import type { CSSProperties } from "react";
import { CompareForm } from "@/components/compare/compare-form";
import { Race } from "@/components/compare/race";
import { Scrub } from "@/components/common/scrub";
import { Share } from "@/components/share/share";
import { runningTotal, verdict } from "@/lib/compare/rounds";
import { number } from "@/lib/utils/dates";
import { syncPast } from "@/lib/leaderboard/sync";
import { rememberRecap } from "@/lib/recap/store";
import { logEvent } from "@/lib/logging/discord";
import { loadVersus } from "@/lib/compare/data";
import {
  ANALYTICS_EVENTS,
  COMPARE_PROBLEMS,
  FIRST_DAY,
  YEAR,
} from "@/constants";
import type { RoundRowProps, VersusPageProps, Year } from "@/types";
import { TrackView } from "@/components/analytics/track-view";
import { needsHumanCheck } from "@/lib/security/access";
import { HumanCheck } from "@/components/security/human-check";

export async function generateMetadata({
  params,
}: VersusPageProps): Promise<Metadata> {
  const { a, b } = await params;
  if (await needsHumanCheck(a, b)) {
    return { title: "Compare", robots: { index: false } };
  }
  const result = await loadVersus(a, b);
  if (!result.ok) return { title: "Not found", robots: { index: false } };
  const [left, right] = [result.a.profile.login, result.b.profile.login];
  const title = `${left} vs ${right} on GitHub in ${YEAR}`;
  const description = `${verdict(left, right, result.rounds)}. ${number(result.a.stats.total)} and ${number(result.b.stats.total)} contributions in ${YEAR}.`;
  const images = [
    {
      url: `/compare/${left}/${right}/card`,
      width: 1600,
      height: 900,
      alt: title,
    },
  ];
  return {
    title,
    description,
    alternates: { canonical: `/compare/${[left, right].sort().join("/")}` },
    openGraph: { title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function VersusPage({ params }: VersusPageProps) {
  const { a, b } = await params;
  if (await needsHumanCheck(a, b)) return <HumanCheck />;
  const result = await loadVersus(a, b);
  if (!result.ok) {
    return (
      <main>
        <section className="scene hero">
          <h1>
            Couldn’t load{" "}
            <span>{decodeURIComponent(result.failed).slice(0, 39)}.</span>
          </h1>
          <p className="lead">{COMPARE_PROBLEMS[result.reason]}</p>
          <CompareForm
            a={decodeURIComponent(a).slice(0, 39)}
            b={decodeURIComponent(b).slice(0, 39)}
          />
        </section>
      </main>
    );
  }

  const people = [result.a, result.b];
  after(async () => {
    for (const person of result.unsaved) await rememberRecap(person);
    await logEvent({
      kind: "compared",
      title: `${left} vs ${right}`,
      detail: outcome,
      path: page,
    });
    await syncPast();
  });
  const [left, right] = people.map(({ profile }) => profile.login);
  const page = `/compare/${left}/${right}`;
  const outcome = verdict(left, right, result.rounds);
  const runner = ({ profile, days }: Year) => ({
    login: profile.login,
    totals: runningTotal(days),
  });

  return (
    <main className="versus-page">
      <TrackView
        event={ANALYTICS_EVENTS.compareOpened}
        properties={{ first: left, second: right, outcome }}
      />
      <section className="scene versus-top">
        <h1>
          {left} <span>vs {right}.</span>
        </h1>
        <p className="lead">{outcome}.</p>
      </section>

      <Scrub className="scene">
        <div className="sides">
          {people.map(({ profile }, i) => (
            <Link
              key={i}
              href={`/${profile.login}`}
              prefetch={false}
              data-side={i ? "b" : "a"}
            >
              <Image
                className="avatar"
                src={profile.avatar}
                width={72}
                height={72}
                alt=""
                unoptimized
              />
              <strong>{profile.login}</strong>
            </Link>
          ))}
        </div>
        <dl className="rounds">
          {result.rounds.map((round, i) => (
            <RoundRow key={round.label} round={round} index={i} />
          ))}
        </dl>
      </Scrub>

      <Scrub className="scene part race-scene">
        <h2>
          Who was ahead, <span>and when.</span>
        </h2>
        <Race
          a={runner(result.a)}
          b={runner(result.b)}
          year={YEAR}
          first={FIRST_DAY}
        />
      </Scrub>

      <Scrub id="card" className="scene card-scene part">
        <h2>
          Settle it <span>in public.</span>
        </h2>
        <Share
          isPlain
          card={`${page}/card`}
          page={page}
          filename={`${left}-vs-${right}-${YEAR}.png`}
          text={`${left} vs ${right} on GitHub in ${YEAR}.\n\n${outcome}.`}
        />
      </Scrub>

      <Scrub className="scene part">
        <h2>Go again.</h2>
        <CompareForm a={left} />
      </Scrub>
    </main>
  );
}

function RoundRow({ round: { label, a, b }, index }: RoundRowProps) {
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
