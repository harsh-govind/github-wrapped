import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div>
        <p>Independent project, not affiliated with GitHub.</p>
        <nav aria-label="Footer">
          <Link href="/policy">Policy</Link>
        </nav>
      </div>
    </footer>
  );
}
