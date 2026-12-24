import { YEAR } from "@/constants";

export default function Loading() {
  return (
    <main className="loading" role="status">
      <div aria-hidden="true" className="filling">
        {Array.from({ length: 7 * 20 }, (_, i) => (
          <i
            key={i}
            style={{
              animationDelay: `${Math.floor(i / 7) * 55 + ((i * 37) % 7) * 40}ms`,
            }}
          />
        ))}
      </div>
      <p>Reading {YEAR}</p>
    </main>
  );
}
