import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <main>
      <div className="plain-top"><SiteHeader /></div>
      <section className="section">
        <h1>This road doesn’t go anywhere</h1>
        <p className="section-lead">The page may have moved, or the date hasn’t happened yet.</p>
        <p className="share-actions"><Link className="button" href="/">Back to the race</Link></p>
      </section>
    </main>
  );
}
