import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { Bars } from "@/components/bars";
import { GitHubMark } from "@/components/github-mark";
import { RecapFilm } from "@/components/film/recap-film";
import { Heatmap } from "@/components/heatmap";
import { Lookup } from "@/components/lookup";
import { Roadmap } from "@/components/roadmap";
import { Scrub } from "@/components/scrub";
import { Seal } from "@/components/seal";
import { Share } from "@/components/share";
import { LazyStudio } from "@/components/video/lazy-studio";
import { HOST } from "@/lib/address";
import { currentMember } from "@/lib/auth";
import { findBadges, type Badge } from "@/lib/badges";
import { longDate, number, plural, weekday } from "@/lib/dates";
import { FIRST_DAY, YEAR } from "@/lib/edition";
import { raceRecord } from "@/lib/ranking";
import { findScenes } from "@/lib/scenes";
import { loadYear, type Year, type YearResult } from "@/lib/year";

type Props = PageProps<"/[username]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const result = await loadYear(username);
  if (!result.ok) return { title: "Not found", robots: { index: false } };

  const { profile, stats } = result.data;
  const title = `${profile.login}’s ${YEAR}`;
  const description = summary(result.data);
  const images = [{ url: `/${profile.login}/card`, width: 1600, height: 900, alt: `${title}: ${plural(stats.total, "contribution")}` }];
  return {
    title,
    description,
    openGraph: { title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

function summary({ stats }: Year) {
  const parts = [plural(stats.total, "contribution"), plural(stats.activeDays, "active day")];
  if (stats.streak && stats.streak.days > 1) parts.push(`a ${stats.streak.days} day streak`);
  return parts.join(", ");
}

export default async function RecapPage({ params }: Props) {
  const { username } = await params;
  const result = await loadYear(username);
  if (!result.ok) return <Problem username={username} reason={result.reason} />;

  const data = result.data;
  const { profile, year, days, milestones, commits, stats } = data;
  const [race, me] = await Promise.all([raceRecord(profile.login), currentMember()]);
  const badges = findBadges({ login: profile.login, race, ...data });
  const page = `/${profile.login}`;

  const earned = badges.filter((badge) => badge.tier !== null).length;
  const partial = !data.pulls || !commits || !data.repos;

  const scenes = findScenes(data);
  const levels = days.map((day) => day.level);
  const counts = days.map((day) => day.count);
  const whose = me?.login === profile.login ? "My" : `${profile.login}’s`;

  return (
    <main className="recap">
      <h1 className="sr-only">{profile.login}’s {year} on GitHub</h1>
      <RecapFilm
        key={page} scenes={scenes} offset={weekday(FIRST_DAY)} levels={levels} counts={counts} hours={commits?.byHour ?? null}
      />

      {stats.total > 0 && (
        <Scrub id="video" className="scene card-scene">
          <h2>Now with sound, <span>as a video.</span></h2>
          <LazyStudio
            scenes={scenes} offset={weekday(FIRST_DAY)} levels={levels} counts={counts} hours={commits?.byHour ?? null}
            person={{ name: profile.name, login: profile.login, avatar: profile.avatar }} year={year} total={stats.total}
            facts={[
              ["longest streak", plural(stats.streak?.days ?? 0, "day")], ["active days", number(stats.activeDays)],
              ["best day", number(stats.busiestDay?.count ?? 0)],
            ]}
            host={HOST} filename={`${profile.login}-${year}`} poster={`${page}/card`}
            post={`${whose} ${year} on GitHub.\n\nGet yours at ${HOST}`}
          />
        </Scrub>
      )}

      <Scrub id="card" className="scene card-scene">
        <h2>The whole year, <span>on one card.</span></h2>
        <Share
          card={`${page}/card`} page={page} filename={`${profile.login}-${year}.png`}
          text={`${whose} ${year} on GitHub:\n\n${summary(data)}.`}
        />
        {partial && <p className="notice" role="status">GitHub is limiting requests, so some details are missing. Reload in a minute.</p>}
      </Scrub>

      <Scrub id="roadmap" className="roadmap-scene" pinned>
        <div className="scene">
          <h2>How {year} went, <span>step by step.</span></h2>
          <Roadmap milestones={milestones} />
        </div>
      </Scrub>

      <Scrub id="badges" className="badge-scene" pinned>
        <div className="scene">
          <h2>{plural(earned, "badge")}, <span>earned this year.</span></h2>
          <Badges badges={badges} />
        </div>
      </Scrub>

      <Scrub id="stats" className="scene stats-scene">
        <h2>Where the <span>work went.</span></h2>
        <Heatmap year={year} days={days} />
        <Details data={data} />
      </Scrub>

      <Scrub className="scene end-scene">
        <h2>Now see <span>where you rank.</span></h2>
        <p>
          <Link className="button" href="/leaderboard">{year} leaderboard</Link>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          {!me && <a className="button quiet" href="/auth/login"><GitHubMark size={16} /> Sign in to compete</a>}
        </p>
      </Scrub>
    </main>
  );
}

const FAMILIES = ["contributions", "streak", "active", "burst", "merged", "outside", "repos", "years", "wins", "months"];

/** Where a badge floats before it drops into the grid: its own drift, tilt and turn to fall. */
const scatter = (i: number) => ({
  "--i": i, "--x": `${((i * 37) % 44) - 14}vw`, "--y": `${-22 - ((i * 23) % 26)}svh`, "--turn": `${((i * 53) % 90) - 45}deg`,
}) as CSSProperties;

function Badges({ badges }: { badges: Badge[] }) {
  return (
    <ul className="badges">
      {badges.map(({ id, unit, value, tier, level, next, earnedOn }, i) => (
        <li key={id} data-earned={tier !== null || undefined} style={scatter(i)}>
          <GitHubMark size={16} />
          <Seal family={FAMILIES.indexOf(id)} level={level} value={tier ?? next!} earned={tier !== null} />
          <h3>{number(tier ?? next!)} {(tier ?? next) === 1 ? singular(unit) : unit}</h3>
          <p>
            {tier === null ? `${number(value)} of ${number(next!)}` : next ? `${number(next - value)} more for ${number(next)}` : earnedOn ? `Reached ${longDate(earnedOn)}` : "Top level"}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** "days won" for one is "day won". */
const singular = (unit: string) =>
  unit.replace("repositories", "repository").replace(/^(day|month|project|year|contribution|pull request)s\b/, "$1");

const hourName = (hour: number) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

function Details({ data: { commits, pulls, repos, profile } }: { data: Year }) {
  const languages = new Map(repos?.map((repo) => [repo.fullName, repo.language]));
  const byLanguage = new Map<string, number>();
  for (const { repo, commits: count } of commits?.byRepo ?? []) {
    const language = languages.get(repo);
    if (language) byLanguage.set(language, (byLanguage.get(language) ?? 0) + count);
  }
  const outside = new Map<string, number>();
  for (const { repo } of pulls?.earliest ?? []) {
    if (!repo.toLowerCase().startsWith(`${profile.login.toLowerCase()}/`)) outside.set(repo, (outside.get(repo) ?? 0) + 1);
  }
  const top = (counts: Map<string, number>, limit = 5) =>
    [...counts].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([label, value]) => ({ label, value }));
  const repo = (row: { label: string; value: number }) => ({ ...row, url: `https://github.com/${row.label}` });
  const counted = !commits ? "" : commits.exact
    ? plural(commits.total, "public commit")
    : `Estimated from ${number(commits.sampled)} of ${number(commits.total)} public commits`;
  const timed = commits && commits.sampled < commits.total ? `From ${number(commits.sampled)} of ${number(commits.total)} commits` : counted;
  const hours = commits?.byHour ? commits.byHour.map((value, hour) => ({ label: hourName(hour), value })) : [];

  const lists = [
    { title: "Repositories", note: counted, rows: (commits?.byRepo ?? []).slice(0, 5).map((r) => repo({ label: r.repo, value: r.commits })) },
    { title: "Languages", note: "Commits to their own repositories", rows: top(byLanguage) },
    {
      title: "Pull requests to others", rows: top(outside).map(repo),
      note: pulls && pulls.total > pulls.earliest.length ? `The first ${pulls.earliest.length} of ${number(pulls.total)}` : "Projects they don’t own",
    },
    { title: "Busiest hours", note: timed, rows: hours.toSorted((a, b) => b.value - a.value).slice(0, 5) },
  ].filter(({ rows }) => rows.length > 0);
  return <div className="details">{lists.map((list) => <Bars key={list.title} {...list} />)}</div>;
}

type Reason = Extract<YearResult, { ok: false }>["reason"];

function Problem({ username, reason }: { username: string; reason: Reason }) {
  const [start, end, text] = {
    missing: ["No such", "profile.", `GitHub has nobody called “${decodeURIComponent(username)}”. Check the spelling and try again.`],
    organization: ["That’s an", "organization.", "Organizations don’t have a contribution history. Try one of the people in it."],
    limited: ["GitHub is", "busy.", "GitHub is limiting requests from this site. Wait a minute, then try again."],
    failed: ["Couldn’t reach", "GitHub.", "Something went wrong while reading this profile. Try again in a moment."],
  }[reason];
  return (
    <main>
      <section className="scene hero">
        <h1>{start} <span>{end}</span></h1>
        <p className="lead">{text}</p>
        <Lookup />
      </section>
    </main>
  );
}
