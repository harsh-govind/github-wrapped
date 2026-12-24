import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div>
        <p>
          GitHub Recap is an independent project. It isn’t made by, endorsed by or affiliated with GitHub.
          GitHub and its logo are trademarks of GitHub, Inc.
        </p>
        <nav aria-label="Footer">
          <Link href="/leaderboard">Leaderboard</Link>
          <Link href="/policy">Policy</Link>
        </nav>
      </div>
    </footer>
  );
}
