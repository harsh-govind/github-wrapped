import Link from "next/link";
import { Suspense } from "react";
import { leave, signOut } from "@/app/actions";
import { currentMember } from "@/lib/auth";
import { Avatar } from "./avatar";
import { GitHubMark } from "./github-mark";
import { LeaveButton } from "./leave-button";

export function Header() {
  return (
    <header className="header">
      <div>
        <Link href="/" className="wordmark">GitHub <b>Recap</b></Link>
        <nav>
          <Link href="/leaderboard">Leaderboard</Link>
          <Suspense><Account /></Suspense>
        </nav>
      </div>
    </header>
  );
}

async function Account() {
  const me = await currentMember();
  // A plain link: signing in leaves the site, so there is nothing to prefetch.
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  if (!me) return <a className="boxed" href="/auth/login"><GitHubMark /> Sign in</a>;
  return (
    <details className="account">
      <summary className="boxed"><Avatar id={me.id} size={24} /> <span>{me.login}</span></summary>
      <div>
        <Link href={`/${me.login}`} prefetch={false}>Your recap</Link>
        <form action={signOut}><button>Sign out</button></form>
        <form action={leave}><LeaveButton /></form>
      </div>
    </details>
  );
}
