import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Bars } from "@/components/bars";
import { Frame } from "@/components/frame";
import { GitHubMark } from "@/components/github-mark";
import { RecapFilm } from "@/components/film/recap-film";
import { Heatmap } from "@/components/heatmap";
import { Lookup } from "@/components/lookup";
import { Roadmap } from "@/components/roadmap";
import { Seal } from "@/components/seal";
import { Share } from "@/components/share";
import { currentMember } from "@/lib/auth";
import { findBadges, type Badge } from "@/lib/badges";
import { MONTHS, WEEKDAYS, longDate, number, plural, weekday } from "@/lib/dates";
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
  const { profile, year, stats, days, milestones, commits } = data;
  const [race, me] = await Promise.all([raceRecord(profile.login), currentMember()]);
  const badges = findBadges({ login: profile.login, race, ...data });
  const page = `/${profile.login}`;

  return (
    <main>
      <RecapFilm
        key={page} scenes={findScenes(data)} offset={weekday(FIRST_DAY)} levels={days.map((day) => day.level)} counts={days.map((day) => day.count)}
        hours={commits?.byHour ?? null}
      />
      <div className="rails">
        <section className="person" id="share">
          <Image className="avatar" src={profile.avatar} width={48} height={48} alt="" />
          <h1>{profile.login}’s <em>{year}</em></h1>
          <a className="profile-link" href={`https://github.com/${profile.login}`}><GitHubMark /> Open on GitHub</a>
        </section>

        {(!data.pulls || !commits || !data.repos) && (
          <p className="notice" role="status">
            GitHub is limiting requests right now, so some commits, pull requests or repositories are missing.
            Reload in a minute to fill them in.
          </p>
        )}

        {stats.total > 0 && (
          <>
            <Share
              card={`${page}/card`} page={page} filename={`${profile.login}-${year}.png`}
              text={`${me?.login === profile.login ? "My" : `${profile.login}’s`} ${year} on GitHub:\n\n${summary(data)}.`}
            />

            <section className="block">
              <div className="block-head"><h2>Roadmap</h2><p>{plural(milestones.length, "milestone")}, in the order they happened</p></div>
              <Roadmap milestones={milestones} />
            </section>

            <section className="block">
              <div className="block-head"><h2>Badges</h2><p>{badges.filter((badge) => badge.tier !== null).length} earned in {year}</p></div>
              <Badges badges={badges} />
            </section>

            <section className="block">
              <div className="block-head"><h2>Every day</h2><p>{stats.activeDays} active days out of {stats.daysSoFar}</p></div>
              <Heatmap year={year} days={days} />
            </section>

            <Details data={data} />
          </>
        )}

        <section className="block join">
          <h2>{me ? "See where you stand" : "Race other developers"}</h2>
          <p>{me ? "Your public commits count towards today’s, this week’s and this month’s ranking." : "Sign in with GitHub to join the leaderboard. There’s a winner every day."}</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          {me ? <Link className="button" href="/leaderboard">Open the leaderboard</Link> : <a className="button" href="/auth/login"><GitHubMark /> Sign in with GitHub</a>}
        </section>
      </div>
    </main>
  );
}

const FAMILIES = ["contributions", "streak", "active", "burst", "merged", "outside", "repos", "years", "wins", "months"];

function Badges({ badges }: { badges: Badge[] }) {
  return (
    <ul className="badges">
      {badges.map(({ id, unit, value, tier, level, next, earnedOn }) => (
        <li key={id} data-earned={tier !== null || undefined}>
          <GitHubMark size={18} />
          <Seal family={FAMILIES.indexOf(id)} level={level} value={tier ?? next!} earned={tier !== null} />
          <h3>{number(tier ?? next!)} {(tier ?? next) === 1 ? singular(unit) : unit}</h3>
          <p>
            {tier !== null && earnedOn ? `Reached ${longDate(earnedOn)}` : tier !== null ? `${number(value)} so far` : `${number(value)} of ${number(next!)}`}
          </p>
          {tier !== null && next !== null && <p>{number(next - value)} more for {number(next)}</p>}
        </li>
      ))}
    </ul>
  );
}

/** "days won" for one is "day won". */
const singular = (unit: string) =>
  unit.replace("repositories", "repository").replace(/^(day|month|project|year|contribution|pull request)s\b/, "$1");

const hourName = (hour: number) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

function Details({ data: { stats, commits, pulls, repos, profile, days } }: { data: Year }) {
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
  const top = (counts: Map<string, number>, limit = 6) =>
    [...counts].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([label, value]) => ({ label, value }));
  const repo = (row: { label: string; value: number }) => ({ ...row, url: `https://github.com/${row.label}` });
  const counted = !commits ? "" : commits.exact
    ? plural(commits.total, "public commit")
    : `Estimated from ${number(commits.sampled)} of ${number(commits.total)} public commits`;
  const timed = commits && commits.sampled < commits.total ? `From ${number(commits.sampled)} of ${number(commits.total)} commits` : counted;
  const reached = Number(days[days.length - 1].date.slice(5, 7));
  const hours = commits?.byHour ? commits.byHour.map((value, hour) => ({ label: hourName(hour), value })) : [];

  const lists = [
    { title: "Repositories", note: counted, rows: (commits?.byRepo ?? []).slice(0, 6).map((r) => repo({ label: r.repo, value: r.commits })) },
    { title: "Languages", note: "Commits to their own repositories", rows: top(byLanguage) },
    {
      title: "Pull requests to others", rows: top(outside).map(repo),
      note: pulls && pulls.total > pulls.earliest.length ? `The first ${pulls.earliest.length} of ${number(pulls.total)}` : "Projects they don’t own",
    },
    { title: "By month", note: "All contributions", rows: MONTHS.slice(0, reached).map((label, i) => ({ label, value: stats.byMonth[i] })) },
    { title: "By weekday", note: "All contributions", rows: WEEKDAYS.map((label, i) => ({ label, value: stats.byWeekday[i] })) },
    { title: "Busiest hours", note: timed, rows: hours.toSorted((a, b) => b.value - a.value).slice(0, 7) },
  ].filter(({ rows }) => rows.length > 0);
  return (
    <section className="block">
      <div className="block-head"><h2>Details</h2></div>
      <div className="details">{lists.map((list) => <Bars key={list.title} {...list} />)}</div>
    </section>
  );
}

type Reason = Extract<YearResult, { ok: false }>["reason"];

function Problem({ username, reason }: { username: string; reason: Reason }) {
  const [title, text] = {
    missing: ["No such profile", `GitHub has nobody called “${decodeURIComponent(username)}”. Check the spelling and try again.`],
    organization: ["That’s an organization", "Organizations don’t have a contribution history. Try one of the people in it."],
    limited: ["GitHub is busy", "GitHub is limiting requests from this site. Wait a minute, then try again."],
    failed: ["Couldn’t reach GitHub", "Something went wrong while reading this profile. Try again in a moment."],
  }[reason];
  return (
    <main className="rails">
      <section className="hero">
        <h1>{title}</h1>
        <p className="lead">{text}</p>
        <Frame><Lookup /></Frame>
      </section>
    </main>
  );
}
