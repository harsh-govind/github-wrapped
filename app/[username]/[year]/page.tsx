import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Calendar } from "@/components/calendar";
import { Columns, Rows } from "@/components/charts";
import { CopyLink } from "@/components/copy-link";
import { LookupForm } from "@/components/lookup-form";
import { SiteHeader } from "@/components/site-header";
import { Stone } from "@/components/stone";
import { Terrain } from "@/components/terrain";
import { MONTHS, WEEKDAYS, longDate, number, plural, shortMonth } from "@/lib/dates";
import { monthName, type Kind, type Milestone } from "@/lib/milestones";
import { FIRST_YEAR, loadYear, type Year, type YearResult } from "@/lib/year";

type Props = PageProps<"/[username]/[year]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username, year } = await params;
  const result = await loadYear(username, year);
  if (!result.ok) return { title: "Year not found", robots: { index: false } };

  const { profile, stats } = result.data;
  const title = `${profile.login}’s ${year} on GitHub`;
  const description = `${plural(stats.total, "contribution")} across ${plural(stats.activeDays, "active day")}.`;
  const images = [{ url: `/${profile.login}/${year}/card`, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    openGraph: { title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function YearPage({ params }: Props) {
  const { username, year } = await params;
  const result = await loadYear(username, year);
  if (!result.ok) return <Problem username={username} reason={result.reason} />;

  const data = result.data;
  const { profile, stats, milestones } = data;
  const card = `/${profile.login}/${data.year}/card`;

  return (
    <main>
      <div className="hero">
        <SiteHeader />
        <Sign data={data} />
        {stats.total > 0 && (
          <Terrain year={data.year} weeks={stats.weeks} previousWeeks={data.previousWeeks} milestones={milestones} />
        )}
      </div>

      {(!data.pulls || !data.commits || !data.repos) && (
        <p className="partial" role="status">
          GitHub is limiting requests right now, so some commits, pull requests or repositories
          are missing. Reload in a minute to fill them in.
        </p>
      )}

      {stats.total === 0 ? (
        <section className="section">
          <h2>No public contributions in {data.year}</h2>
          <p className="section-lead">Pick another year from the tabs on the sign.</p>
        </section>
      ) : (
        <>
          <section className="section">
            <h2>Milestones</h2>
            <Key milestones={milestones} />
            <MilestoneRoad milestones={milestones} avatar={profile.avatar} />
          </section>

          <section className="section">
            <h2>Every day</h2>
            <Calendar year={data.year} days={data.days} />
            <MonthTable data={data} />
          </section>

          <Rhythm data={data} />
          <Places data={data} />

          <section className="section share">
            <div>
              <h2>Share it</h2>
              <p className="section-lead">The card also shows up when you post this page’s link.</p>
              <p className="share-actions">
                <a className="button" href={card} download={`${profile.login}-${data.year}.png`}>
                  Download card
                </a>
                <CopyLink />
              </p>
            </div>
            <Image src={card} unoptimized width={1200} height={630} loading="lazy" alt={`Card showing ${profile.login}’s ${data.year} totals`} />
          </section>
        </>
      )}

      <footer className="footer">
        Public activity only, read from GitHub and refreshed about every hour.
      </footer>
    </main>
  );
}

function Sign({ data }: { data: Year }) {
  const { profile, stats, year, years, pulls, repos, previousSameSpan } = data;
  const created = repos?.filter((r) => !r.fork && r.createdAt.startsWith(`${year}-`)).length;
  const rows: [string, string][] = [
    ["Active days", number(stats.activeDays)],
    ["Longest streak", plural(stats.streak?.days ?? 0, "day")],
  ];
  if (stats.total) rows.push(["Busiest month", monthName(stats.busiestMonth.month)]);
  if (pulls) {
    rows.push(["Pull requests opened", number(pulls.total)]);
    rows.push(["Pull requests merged", number(pulls.merged)]);
    rows.push(["Issues opened", number(pulls.issues)]);
  }
  if (created !== undefined) rows.push(["Repositories created", number(created)]);

  return (
    <div className="gantry">
      <nav className="exits" aria-label="Year">
        {years.map((y) => (
          <Link key={y} href={`/${profile.login}/${y}`} prefetch={false} aria-current={y === year ? "page" : undefined}>
            {y}
          </Link>
        ))}
      </nav>
      <div className="sign sign-year">
        <div>
          <h1 className="sign-name">
            <Image src={profile.avatar} width={56} height={56} alt="" priority />
            <span>
              {profile.name}
              <small>
                <a href={`https://github.com/${profile.login}`}>github.com/{profile.login}</a>
              </small>
            </span>
          </h1>
          <p className="sign-total">
            <strong>{number(stats.total)}</strong>
            contributions in {year}
          </p>
          <Comparison now={stats.total} before={previousSameSpan} data={data} />
        </div>
        <dl className="distances">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Comparison({ now, before, data }: { now: number; before: number | null; data: Year }) {
  if (!before || !now) return null;
  const last = data.days[data.days.length - 1].date;
  const span = last.endsWith("12-31") ? `${data.year - 1}` : `${data.year - 1} by ${longDate(last)}`;
  const ratio = now / before;
  const text =
    ratio >= 3 ? `${number(Math.round(ratio))} times ${span}`
    : Math.round((ratio - 1) * 100) === 0 ? `Level with ${span}`
    : `${Math.abs(Math.round((ratio - 1) * 100))}% ${ratio > 1 ? "more" : "fewer"} than ${span}`;
  return <p className="sign-compare">{text}</p>;
}

const KINDS: Record<Kind, string> = {
  contributions: "Contribution counts",
  code: "Commits and pull requests",
  repositories: "New repositories",
  rhythm: "Streaks and anniversaries",
};

function Key({ milestones }: { milestones: Milestone[] }) {
  const present = new Set(milestones.map((milestone) => milestone.kind));
  return (
    <ul className="stone-key">
      {(Object.keys(KINDS) as Kind[]).filter((kind) => present.has(kind)).map((kind) => (
        <li key={kind}><Stone kind={kind} /> {KINDS[kind]}</li>
      ))}
    </ul>
  );
}

const ROW = 136;

/** A centre line that swings away from each stone, in a column 160 units wide. */
function windingPath(rows: number): string {
  const x = (row: number) => (row % 2 ? 108 : 52);
  let path = `M80,0 C80,${ROW / 4} ${x(0)},${ROW / 4} ${x(0)},${ROW / 2}`;
  for (let row = 1; row < rows; row++) {
    path += ` C${x(row - 1)},${row * ROW} ${x(row)},${row * ROW} ${x(row)},${(row + 0.5) * ROW}`;
  }
  const end = rows * ROW;
  return `${path} C${x(rows - 1)},${end - ROW / 4} 80,${end - ROW / 4} 80,${end}`;
}

function MilestoneRoad({ milestones, avatar }: { milestones: Milestone[]; avatar: string }) {
  const path = windingPath(milestones.length);
  return (
    <div className="winding">
      <div className="winding-road" aria-hidden="true">
        <svg viewBox={`0 0 160 ${milestones.length * ROW}`} preserveAspectRatio="none">
          <path className="winding-asphalt" d={path} />
          <path className="winding-line" d={path} />
        </svg>
        <span className="runner" style={{ offsetPath: `path("${path}")` }}>
          <Image src={avatar} width={40} height={40} alt="" />
        </span>
      </div>
      <ol>
        {milestones.map((milestone) => (
          <li key={milestone.id} id={milestone.id} style={{ height: ROW }}>
            <Stone kind={milestone.kind} cap={shortMonth(milestone.date)} face={String(Number(milestone.date.slice(8)))} />
            <div>
              <h3>
                <time className="sr-only" dateTime={milestone.date}>{longDate(milestone.date)}: </time>
                {milestone.url ? <a href={milestone.url}>{milestone.title}</a> : milestone.title}
              </h3>
              {milestone.detail && <p>{milestone.detail}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function MonthTable({ data: { stats, days } }: { data: Year }) {
  const reached = Number(days[days.length - 1].date.slice(5, 7));
  return (
    <details className="table">
      <summary>Totals by month</summary>
      <table>
        <thead><tr><th scope="col">Month</th><th scope="col">Contributions</th></tr></thead>
        <tbody>
          {MONTHS.slice(0, reached).map((month, i) => (
            <tr key={month}><th scope="row">{monthName(i)}</th><td>{number(stats.byMonth[i])}</td></tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

const hourName = (hour: number) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

function Rhythm({ data: { stats, commits } }: { data: Year }) {
  return (
    <section className="section pair">
      <div>
        <h2>By weekday</h2>
        <p className="section-lead">All contributions</p>
        <Columns unit="contributions" bars={WEEKDAYS.map((label, i) => ({ label, value: stats.byWeekday[i] }))} />
      </div>
      {commits && commits.total > 0 && (
        <div>
          <h2>By hour</h2>
          <p className="section-lead">{sampleNote(commits)}, in each commit’s own time zone</p>
          <Columns
            unit="commits"
            bars={commits.byHour.map((value, hour) => ({
              label: hourName(hour), value, tick: hour % 6 ? "" : hourName(hour),
            }))}
          />
        </div>
      )}
    </section>
  );
}

const sampleNote = ({ total, sampled }: NonNullable<Year["commits"]>) =>
  sampled < total
    ? `Estimated from ${number(sampled)} of ${number(total)} public commits`
    : plural(total, "public commit");

function Places({ data: { commits, pulls, repos, profile } }: { data: Year }) {
  const own = `${profile.login.toLowerCase()}/`;
  const byLanguage = new Map<string, number>();
  const languages = new Map(repos?.map((repo) => [repo.fullName, repo.language]));
  for (const { repo, commits: count } of commits?.byRepo ?? []) {
    const language = languages.get(repo);
    if (language) byLanguage.set(language, (byLanguage.get(language) ?? 0) + count);
  }
  const outside = new Map<string, number>();
  for (const { repo } of pulls?.earliest ?? []) {
    if (!repo.toLowerCase().startsWith(own)) outside.set(repo, (outside.get(repo) ?? 0) + 1);
  }
  const top = (counts: Map<string, number>) =>
    [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
  const link = (row: { label: string; value: number }) => ({ ...row, url: `https://github.com/${row.label}` });

  const blocks = [
    {
      title: "Most commits",
      note: commits ? sampleNote(commits) : "",
      rows: (commits?.byRepo ?? []).slice(0, 6).map((r) => link({ label: r.repo, value: r.commits })),
    },
    {
      title: "Pull requests to others",
      note: pulls && pulls.total > pulls.earliest.length
        ? `Counted from the first ${pulls.earliest.length} of ${number(pulls.total)}`
        : "Projects they don’t own",
      rows: top(outside).map(link),
    },
    { title: "Languages", note: "Commits to their own repositories", rows: top(byLanguage) },
  ].filter((block) => block.rows.length > 0);

  if (blocks.length === 0) return null;
  return (
    <section className="section trio">
      {blocks.map(({ title, note, rows }) => (
        <div key={title}>
          <h2>{title}</h2>
          <p className="section-lead">{note}</p>
          <Rows rows={rows} />
        </div>
      ))}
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
    "bad-year": ["That year isn’t on the map", `Pick a year from ${FIRST_YEAR}, when GitHub opened, up to now.`],
  }[reason];
  return (
    <main className="notice">
      <SiteHeader />
      <div className="gantry">
        <div className="sign">
          <h1>{title}</h1>
          <p className="sign-lead">{text}</p>
          <LookupForm />
        </div>
      </div>
      <div className="road" aria-hidden="true" />
    </main>
  );
}
