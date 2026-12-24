import Link from "next/link";

export default function NotFound() {
  return (
    <main className="rails">
      <section className="hero">
        <h1>Nothing here</h1>
        <p className="lead">The page may have moved, or the date hasn’t happened yet.</p>
        <p><Link className="button" href="/">Back to the start</Link></p>
      </section>
    </main>
  );
}
