import Link from "next/link";
import { Suspense } from "react";

import { SignInButton } from "@/components/auth/sign-in-button";
import { LeaveButton } from "@/components/auth/leave-button";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/common/avatar";
import {
  CreatorLinks,
  CreatorMenuLinks,
} from "@/components/layout/creator-links";
import { GuestLinks } from "@/components/guest/guest-links";
import { Menu } from "@/components/layout/menu";
import { ShareLink } from "@/components/share/share-link";
import { StarCount } from "@/components/share/star-count";
import { StarLink } from "@/components/share/star-link";
import { APP_NAME } from "@/constants";
import { leave, signIn, signOut } from "@/lib/auth/actions";
import { currentMember } from "@/lib/auth/session";

export function Header() {
  return (
    <header className="header">
      <div>
        <Link href="/" className="wordmark" aria-label={`${APP_NAME}, home`}>
          <Logo />
        </Link>
        <nav aria-label="Main">
          <span className="nav-links">
            <PageLinks />
            <Suspense>
              <PersonalLinks />
            </Suspense>
          </span>
          <CreatorLinks />
          <StarLink className="boxed star-link">
            <span>Star</span>
            <StarCount />
          </StarLink>
          <Suspense fallback={<span className="boxed account-space" />}>
            <Account />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

function PageLinks() {
  return (
    <>
      <Link href="/leaderboard">Leaderboard</Link>
      <Link href="/compare">Compare</Link>
    </>
  );
}

async function PersonalLinks() {
  const me = await currentMember();
  if (!me) return <GuestLinks />;
  return (
    <>
      <Link href={`/${me.login}`} prefetch={false}>
        My recap
      </Link>
      <ShareLink login={me.login} />
    </>
  );
}

async function Account() {
  const me = await currentMember();
  const pages = (
    <span className="menu-links">
      <PageLinks />
      <PersonalLinks />
      <StarLink>Star on GitHub</StarLink>
      <CreatorMenuLinks />
    </span>
  );
  if (!me) {
    return (
      <>
        <form action={signIn}>
          <SignInButton className="boxed" place="header">
            Sign in
          </SignInButton>
        </form>
        <span className="phone-menu">
          <Menu label="Menu">{pages}</Menu>
        </span>
      </>
    );
  }
  return (
    <Menu
      label={
        <>
          <Avatar id={me.id} size={24} /> <span>{me.login}</span>
        </>
      }
    >
      {pages}
      <Link href={`/${me.login}#owner`} prefetch={false}>
        Refresh my data
      </Link>
      <form action={signOut}>
        <button>Sign out</button>
      </form>
      <form action={leave}>
        <LeaveButton />
      </form>
    </Menu>
  );
}
