import Link from "next/link";

import { ConsentLink } from "@/components/analytics/consent-link";
import { Logo } from "@/components/brand/logo";
import { StarLink } from "@/components/share/star-link";

export function Footer() {
  return (
    <footer className="footer">
      <div>
        <div>
          <Link href="/" className="wordmark">
            <Logo size={18} />
          </Link>
          <p>Independent project, not affiliated with GitHub.</p>
        </div>
        <nav aria-label="Footer">
          <Link href="/leaderboard">Leaderboard</Link>
          <Link href="/compare">Compare</Link>
          <Link href="/policy">Policy</Link>
          <ConsentLink />
          <StarLink>GitHub</StarLink>
        </nav>
      </div>
    </footer>
  );
}
