import type { Metadata } from "next";
import { Suspense, type CSSProperties } from "react";
import Link from "next/link";
import { after } from "next/server";
import { Bars } from "@/components/common/bars";
import { GitHubMark } from "@/components/brand/github-mark";
import { RecapFilm } from "@/components/film/recap-film";
import { GuestMe } from "@/components/guest/guest-me";
import { RememberVisit } from "@/components/guest/remember-visit";
import { TypeAndTwin } from "@/components/recap/type-and-twin";
import { JsonLd } from "@/components/seo/json-ld";
import { isHidden } from "@/lib/leaderboard/sync";
import { findPersona } from "@/lib/recap/persona";
import { recapSchema } from "@/lib/seo/schema";
import { Heatmap } from "@/components/recap/heatmap";
import { Lookup } from "@/components/recap/lookup";
import { OwnerPanel } from "@/components/recap/owner-panel";
import { Roadmap } from "@/components/recap/roadmap";
import { Scrub } from "@/components/common/scrub";
import { Seal } from "@/components/recap/seal";
import { Share } from "@/components/share/share";
import { LazyStudio } from "@/components/video/lazy-studio";
import { currentMember } from "@/lib/auth/session";
import { findBadges } from "@/lib/recap/badges";
import { longDate, number, plural, utcTime, weekday } from "@/lib/utils/dates";
import { raceRecord } from "@/lib/leaderboard/data";
import { syncPast } from "@/lib/leaderboard/sync";
import { rememberRecap } from "@/lib/recap/store";
import { findScenes, languageRows, top } from "@/lib/recap/scenes";
import { loadYear } from "@/lib/recap/data";
import {
  ANALYTICS_EVENTS,
  APP_HOST,
  BADGE_FAMILIES,
  FIRST_DAY,
  YEAR,
} from "@/constants";
import type {
  BadgesProps,
  DetailsProps,
  ProblemProps,
  RecapPageProps,
  Year,
} from "@/types";
import { TrackView } from "@/components/analytics/track-view";
import { needsHumanCheck } from "@/lib/security/access";
import { HumanCheck } from "@/components/security/human-check";

export async function generateMetadata({
  params,
}: RecapPageProps): Promise<Metadata> {
  const { username } = await params;
  if (await needsHumanCheck(username)) {
    return {
      title: `${username.slice(0, 39)}’s ${YEAR}`,
      robots: { index: false },
    };
  }
  const result = await loadYear(username);
  if (!result.ok) return { title: "Not found", robots: { index: false } };

  const { profile, stats } = result.data;
  const hidden = profile.id !== null && (await isHidden(profile.id));
  const title = `${profile.login}’s ${YEAR} on GitHub`;
  const description = summary(result.data);
  const images = [
    {
      url: `/${profile.login}/card`,
      width: 1600,
      height: 900,
      alt: `${title}: ${plural(stats.total, "contribution")}`,
    },
  ];
  return {
    title,
    description,
    alternates: { canonical: `/${profile.login}` },
    robots: hidden ? { index: false } : undefined,
    openGraph: {
      title,
      description,
      images,
      type: "profile",
      username: profile.login,
      url: `/${profile.login}`,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

function summary({ stats }: Year) {
  const parts = [
    plural(stats.total, "contribution"),
    plural(stats.activeDays, "active day"),
  ];
  if (stats.streak && stats.streak.days > 1)
    parts.push(`a ${stats.streak.days} day streak`);
  return parts.join(", ");
}

export default async function RecapPage({ params }: RecapPageProps) {
  const { username } = await params;
  if (await needsHumanCheck(username)) return <HumanCheck />;
  const result = await loadYear(username);
  if (!result.ok) return <Problem username={username} reason={result.reason} />;

  const data = result.data;
  const { profile, year, days, milestones, commits, stats } = data;
  const [race, me] = await Promise.all([
    raceRecord(profile.login),
    currentMember(),
  ]);
  after(async () => {
    if (!result.isSaved) await rememberRecap(data);
    await syncPast();
  });
  const persona = findPersona(data);
  const badges = findBadges({ login: profile.login, race, ...data });
  const page = `/${profile.login}`;

  const earned = badges.filter((badge) => badge.tier !== null).length;
  const partial = !data.pulls || !commits || !data.repos;

  const scenes = findScenes({ ...data, badges });
  const levels = days.map((day) => day.level);
  const counts = days.map((day) => day.count);
  const whose = me?.login === profile.login ? "My" : `${profile.login}’s`;

  return (
    <main className="recap">
      <JsonLd data={recapSchema(profile, stats)} />
      <RememberVisit login={profile.login} />
      <TrackView
        event={ANALYTICS_EVENTS.recapOpened}
        properties={{
          profile: profile.login,
          is_own: me?.id === profile.id,
          is_saved: result.isSaved,
          is_partial: partial,
          contributions: stats.total,
          active_days: stats.activeDays,
          longest_streak: stats.streak?.days ?? 0,
          badges: earned,
          type: persona.name,
        }}
      />
      <h1 className="sr-only">
        {profile.login}’s {year} on GitHub
      </h1>
      <RecapFilm
        key={page}
        scenes={scenes}
        offset={weekday(FIRST_DAY)}
        levels={levels}
        counts={counts}
      />

      {stats.total > 0 && (
        <Scrub id="video" className="scene card-scene">
          <h2>
            Now with sound, <span>as a video.</span>
          </h2>
          <LazyStudio
            scenes={scenes}
            offset={weekday(FIRST_DAY)}
            levels={levels}
            counts={counts}
            person={{
              name: profile.name,
              login: profile.login,
              avatar: profile.avatar,
            }}
            year={year}
            total={stats.total}
            facts={[
              ["longest streak", plural(stats.streak?.days ?? 0, "day")],
              ["active days", number(stats.activeDays)],
              ["best day", number(stats.busiestDay?.count ?? 0)],
            ]}
            host={APP_HOST}
            time={utcTime(result.loadedAt)}
            filename={`${profile.login}-${year}`}
            poster={`${page}/card`}
            post={`${whose} ${year} on GitHub.\n\nGet yours at ${APP_HOST}`}
          />
        </Scrub>
      )}

      <Scrub id="card" className="scene card-scene">
        <h2>
          The whole year, <span>on one card.</span>
        </h2>
        <Share
          card={`${page}/card`}
          page={page}
          filename={`${profile.login}-${year}.png`}
          owner={profile.login}
          text={`${whose} ${year} on GitHub:\n\n${summary(data)}.\n${persona.name.replace("The ", "Type: ")}.`}
        />
        {partial && (
          <p className="notice" role="status">
            GitHub is limiting requests, so some details are missing. Reload in
            a minute.
          </p>
        )}
      </Scrub>

      {stats.total > 0 && (
        <Scrub id="type" className="scene part type-scene">
          <Suspense>
            <TypeAndTwin data={data} />
          </Suspense>
        </Scrub>
      )}

      <Scrub id="roadmap" className="roadmap-scene" pinned>
        <div className="scene">
          <h2>
            How {year} went, <span>step by step.</span>
          </h2>
          <Roadmap milestones={milestones} />
        </div>
      </Scrub>

      <Scrub id="badges" className="badge-scene" pinned>
        <div className="scene">
          <h2>
            {plural(earned, "badge")}, <span>earned this year.</span>
          </h2>
          <Badges badges={badges} />
        </div>
      </Scrub>

      <Scrub id="stats" className="scene stats-scene">
        <h2>
          Where the <span>work went.</span>
        </h2>
        <Heatmap year={year} days={days} />
        <Details data={data} />
      </Scrub>

      <section className="scene">
        <OwnerPanel id={profile.id} login={profile.login} />
      </section>

      <Scrub className="scene end-scene">
        <h2>
          Now see <span>where you rank.</span>
        </h2>
        <p>
          <Link className="button" href="/leaderboard">
            {year} leaderboard
          </Link>
          <Link
            className="button quiet"
            href={`/compare?with=${profile.login}`}
          >
            Compare with someone
          </Link>
          {!me && <GuestMe login={profile.login} />}
        </p>
      </Scrub>
    </main>
  );
}

const scatter = (i: number) =>
  ({
    "--i": i,
    "--x": `${((i * 37) % 44) - 14}vw`,
    "--y": `${-22 - ((i * 23) % 26)}svh`,
    "--turn": `${((i * 53) % 90) - 45}deg`,
  }) as CSSProperties;

function Badges({ badges }: BadgesProps) {
  return (
    <ul className="badges">
      {badges.map(({ id, unit, value, tier, level, next, earnedOn }, i) => (
        <li
          key={id}
          data-earned={tier !== null || undefined}
          style={scatter(i)}
        >
          <GitHubMark size={16} />
          <Seal
            family={BADGE_FAMILIES.indexOf(id)}
            level={level}
            value={tier ?? next!}
            earned={tier !== null}
          />
          <h3>
            {number(tier ?? next!)}{" "}
            {(tier ?? next) === 1 ? singular(unit) : unit}
          </h3>
          <p>
            {tier === null
              ? `${number(value)} of ${number(next!)}`
              : next
                ? `${number(next - value)} more for ${number(next)}`
                : earnedOn
                  ? `Reached ${longDate(earnedOn)}`
                  : "Top level"}
          </p>
        </li>
      ))}
    </ul>
  );
}

const singular = (unit: string) =>
  unit
    .replace("repositories", "repository")
    .replace(/^(day|month|project|year|contribution|pull request)s\b/, "$1");

const hourName = (hour: number) =>
  `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

function Details({ data: { commits, pulls, repos, profile } }: DetailsProps) {
  const outside = new Map<string, number>();
  for (const { repo } of pulls?.earliest ?? []) {
    if (!repo.toLowerCase().startsWith(`${profile.login.toLowerCase()}/`))
      outside.set(repo, (outside.get(repo) ?? 0) + 1);
  }
  const list = (counts: Map<string, number>) =>
    top(
      [...counts].map(([label, value]) => ({ label, value })),
      5,
    );
  const repo = (row: { label: string; value: number }) => ({
    ...row,
    url: `https://github.com/${row.label}`,
  });
  const counted = !commits
    ? ""
    : commits.exact
      ? plural(commits.total, "public commit")
      : `Estimated from ${number(commits.sampled)} of ${number(commits.total)} public commits`;
  const timed =
    commits && commits.sampled < commits.total
      ? `From ${number(commits.sampled)} of ${number(commits.total)} commits`
      : counted;
  const hours = commits?.byHour
    ? commits.byHour.map((value, hour) => ({ label: hourName(hour), value }))
    : [];

  const lists = [
    {
      title: "Repositories",
      note: counted,
      rows: (commits?.byRepo ?? [])
        .slice(0, 5)
        .map((r) => repo({ label: r.repo, value: r.commits })),
    },
    {
      title: "Languages",
      note: "Commits to their own repositories",
      rows: top(languageRows(commits, repos), 5),
    },
    {
      title: "Pull requests to others",
      rows: list(outside).map(repo),
      note:
        pulls && pulls.total > pulls.earliest.length
          ? `The first ${pulls.earliest.length} of ${number(pulls.total)}`
          : "Projects they don’t own",
    },
    {
      title: "Busiest hours",
      note: timed,
      rows: hours.toSorted((a, b) => b.value - a.value).slice(0, 5),
    },
  ].filter(({ rows }) => rows.length > 0);
  return (
    <div className="details">
      {lists.map((list) => (
        <Bars key={list.title} {...list} />
      ))}
    </div>
  );
}

function Problem({ username, reason }: ProblemProps) {
  const [start, end, text] = {
    missing: [
      "No such",
      "profile.",
      `GitHub has nobody called “${decodeURIComponent(username)}”. Check the spelling and try again.`,
    ],
    organization: [
      "That’s an",
      "organization.",
      "Organizations don’t have a contribution history. Try one of the people in it.",
    ],
    limited: [
      "GitHub is",
      "busy.",
      "GitHub is limiting requests from this site. Wait a minute, then try again.",
    ],
    failed: [
      "Couldn’t reach",
      "GitHub.",
      "Something went wrong while reading this profile. Try again in a moment.",
    ],
  }[reason];
  return (
    <main>
      <TrackView
        event={ANALYTICS_EVENTS.recapProblem}
        properties={{ reason, profile: username.slice(0, 39) }}
      />
      <section className="scene hero">
        <h1>
          {start} <span>{end}</span>
        </h1>
        <p className="lead">{text}</p>
        <Lookup />
      </section>
    </main>
  );
}
