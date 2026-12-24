import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { leave, signOut } from "@/app/actions";
import { siteAddress } from "@/lib/address";
import { currentMember } from "@/lib/auth";
import { YEAR } from "@/lib/edition";
import { Avatar } from "./avatar";
import { GitHubMark } from "./github-mark";
import { LeaveButton } from "./leave-button";
import { Menu } from "./menu";

export function Header() {
  return (
    <header className="header">
      <div>
        <Link href="/" className="wordmark">GitHub <b>Recap</b></Link>
        <nav>
          <Link href="/leaderboard">Leaderboard</Link>
          <Link href="/compare" className="wide-only">Compare</Link>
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
  const site = siteAddress ?? `http://${(await headers()).get("host")}`;
  // The link's preview is the card, so the post shows it without attaching anything.
  const post = `https://x.com/intent/post?${new URLSearchParams({ text: `My ${YEAR} on GitHub:\n`, url: `${site}/${me.login}` })}`;
  const links = (
    <>
      <Link href={`/${me.login}`} prefetch={false}>My recap</Link>
      <a href={post} target="_blank" rel="noopener">Share on X</a>
    </>
  );
  return (
    <>
      <span className="nav-links">{links}</span>
      <Menu label={<><Avatar id={me.id} size={24} /> <span>{me.login}</span></>}>
        <span className="menu-links">{links}<Link href="/compare">Compare</Link></span>
        <form action={signOut}><button>Sign out</button></form>
        <form action={leave}><LeaveButton /></form>
      </Menu>
    </>
  );
}
