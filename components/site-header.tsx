import Link from "next/link";
import { Suspense } from "react";
import { leave, signOut } from "@/app/actions";
import { currentMember } from "@/lib/auth";
import { Avatar } from "./avatar";
import { LeaveButton } from "./leave-button";
import { Stone } from "./stone";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="wordmark"><Stone kind="contributions" /> GitHub Recap</Link>
      <Suspense><Account /></Suspense>
    </header>
  );
}

async function Account() {
  const me = await currentMember();
  // A plain link: signing in leaves the site, so there is nothing to prefetch.
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  if (!me) return <a className="header-link" href="/auth/login">Sign in</a>;
  return (
    <details className="account">
      <summary aria-label={`Account: ${me.login}`}><Avatar id={me.id} size={40} /></summary>
      <div className="account-menu">
        <p><strong>{me.name}</strong>{me.login}</p>
        <Link href={`/${me.login}`} prefetch={false}>Your year</Link>
        <form action={signOut}><button>Sign out</button></form>
        <form action={leave}><LeaveButton /></form>
      </div>
    </details>
  );
}
