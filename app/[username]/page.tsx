import type { Metadata } from "next";
import Image from "next/image";
import { Bars } from "@/components/bars";
import { Frame } from "@/components/frame";
import { GitHubMark } from "@/components/github-mark";
import { RecapFilm } from "@/components/film/recap-film";
import { Heatmap } from "@/components/heatmap";
import { Lookup } from "@/components/lookup";
import { RecapNav } from "@/components/recap-nav";
import { Roadmap } from "@/components/roadmap";
import { Seal } from "@/components/seal";
import { Share } from "@/components/share";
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
  const { profile, year, days, milestones, commits } = data;
  const [race, me] = await Promise.all([raceRecord(profile.login), currentMember()]);
  const badges = findBadges({ login: profile.login, race, ...data });
  const page = `/${profile.login}`;

  const partial = !data.pulls || !commits || !data.repos;

  return (
    <main className="rails with-side">
      <aside className="side">
        <h1>
          <Image className="avatar" src={profile.avatar} width={28} height={28} alt="" />
          <a href={`https://github.com/${profile.login}`}>{profile.login}</a>
        </h1>
        <RecapNav />
      </aside>
      <div className="sections">
        <section id="film">
          <RecapFilm
            key={page} scenes={findScenes(data)} offset={weekday(FIRST_DAY)} levels={days.map((day) => day.level)}
            counts={days.map((day) => day.count)} hours={commits?.byHour ?? null}
          />
        </section>
        {partial && <p className="notice" role="status">GitHub is limiting requests, so some details are missing. Reload in a minute.</p>}
        <section id="card">
          <h2>Card</h2>
          <Share
            card={`${page}/card`} page={page} filename={`${profile.login}-${year}.png`}
            text={`${me?.login === profile.login ? "My" : `${profile.login}’s`} ${year} on GitHub:\n\n${summary(data)}.`}
          />
        </section>
        <section id="roadmap"><h2>Roadmap</h2><Roadmap milestones={milestones} /></section>
        <section id="badges"><h2>Badges</h2><Badges badges={badges} /></section>
        <section id="stats"><h2>Stats</h2><Heatmap year={year} days={days} /><Details data={data} /></section>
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
