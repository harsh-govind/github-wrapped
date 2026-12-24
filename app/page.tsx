import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { LookupForm } from "@/components/lookup-form";
import { RaceBoard, RaceSkeleton } from "@/components/race-board";
import { Scenery } from "@/components/scenery";
import { SiteHeader } from "@/components/site-header";
import { currentMember } from "@/lib/auth";
import { getBoard, thisMonth } from "@/lib/board";
import { longMonth, plural } from "@/lib/dates";
import { leaders, standings } from "@/lib/race";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <div className="arena">
        <Scenery />
        <SiteHeader />
        <div className="arena-body">
          <div className="pitch">
            <h1>Every day has a winner</h1>
            <p>The most commits takes the day. The most days takes the month.</p>
            <Suspense fallback={<div className="join" />}><Join searchParams={searchParams} /></Suspense>
          </div>
          <Suspense><Leader /></Suspense>
        </div>
      </div>

      <Suspense fallback={<RaceSkeleton />}><RaceBoard /></Suspense>

      <section className="lookup-section">
        <div>
          <h2>See anyone’s year</h2>
          <p className="section-lead">Milestones, streaks and biggest days for any public profile. Looking someone up doesn’t add them to the race.</p>
        </div>
        <LookupForm />
      </section>
      <footer className="footer">
        Counts public commits on default branches: your own repositories, your public organizations
        and projects you send pull requests to. Each commit counts on its author’s local date.
      </footer>
    </main>
  );
}

const NOTICES: Record<string, string> = {
  cancelled: "Sign-in was cancelled. Nothing was saved.",
  failed: "GitHub sign-in didn’t go through. Try again.",
  setup: "Sign-in isn’t set up on this site yet. The owner needs to add GitHub OAuth keys.",
};

async function Join({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const [me, { signin }] = await Promise.all([currentMember(), searchParams]);
  const notice = typeof signin === "string" ? NOTICES[signin] : undefined;
  return (
    <div className="join">
      {me ? (
        <>
          <Link className="button button-large" href={`/${me.login}`} prefetch={false}>See your year</Link>
          <p>You’re in, {me.name.split(" ")[0]}. Commits appear a few minutes after you push.</p>
        </>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="button button-large" href="/auth/login"><GitHubMark /> Sign in with GitHub</a>
          <p>Signing in puts you in the race. It reads public activity only.</p>
        </>
      )}
      {notice && <p className="join-notice" role="alert">{notice}</p>}
    </div>
  );
}

async function Leader() {
  await connection();
  const month = thisMonth();
  const board = await getBoard(month);
  const table = standings(board.days, board.racers);
  const ids = leaders(table);
  const name = longMonth(`${month}-01`);
  if (ids.length === 0) return null;
  const logins = ids.map((id) => board.racers.find((racer) => racer.id === id)!.login);
  return (
    <aside className="leader">
      <div className="sign">
        <p>Leading {name}</p>
        <div className="leader-faces">{ids.slice(0, 3).map((id) => <Avatar key={id} id={id} size={104} leader />)}</div>
        <strong>{logins.length > 3 ? `${logins.length} people` : logins.join(" and ")}</strong>
        <p>{plural(table[0].wins, "day")} won, {plural(table[0].commits, "commit")}</p>
      </div>
    </aside>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="24" height="24" fill="currentColor" aria-hidden="true">
      <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.77-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
    </svg>
  );
}
