import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { leave, signOut } from "@/lib/recap/actions";
import { siteAddress } from "@/lib/app-url";
import { currentMember } from "@/lib/auth/session";
import { Avatar } from "@/components/common/avatar";
import { GitHubMark } from "@/components/brand/github-mark";
import { LeaveButton } from "@/components/auth/leave-button";
import { Menu } from "@/components/layout/menu";
import { YEAR } from "@/constants";

export function Header() {
  return (
    <header className="header">
      <div>
        <Link href="/" className="wordmark">
          GitHub <b>Recap</b>
        </Link>
        <nav>
          <Link href="/leaderboard">Leaderboard</Link>
          <Link href="/compare" className="wide-only">
            Compare
          </Link>
          <Suspense>
            <Account />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

async function Account() {
  const me = await currentMember();
  if (!me)
    return (
      <a className="boxed" href="/auth/login">
        <GitHubMark /> Sign in
      </a>
    );
  const site = siteAddress ?? `http://${(await headers()).get("host")}`;
  const post = `https://x.com/intent/post?${new URLSearchParams({ text: `My ${YEAR} on GitHub:\n`, url: `${site}/${me.login}` })}`;
  const links = (
    <>
      <Link href={`/${me.login}`} prefetch={false}>
        My recap
      </Link>
      <a href={post} target="_blank" rel="noopener">
        Share on X
      </a>
    </>
  );
  return (
    <>
      <span className="nav-links">{links}</span>
      <Menu
        label={
          <>
            <Avatar id={me.id} size={24} /> <span>{me.login}</span>
          </>
        }
      >
        <span className="menu-links">
          {links}
          <Link href="/compare">Compare</Link>
        </span>
        <form action={signOut}>
          <button>Sign out</button>
        </form>
        <form action={leave}>
          <LeaveButton />
        </form>
      </Menu>
    </>
  );
}
