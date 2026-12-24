import { number } from "@/lib/dates";

/** A short list of amounts with a hairline bar under each. */
export function Bars({ title, note, rows }: { title: string; note: string; rows: { label: string; value: number; url?: string }[] }) {
  const peak = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="bars">
      <h3>{title}</h3>
      <p>{note}</p>
      <ol>
        {rows.map(({ label, value, url }) => (
          <li key={label}>
            <span>{url ? <a href={url}>{label}</a> : label}</span>
            <span>{number(value)}</span>
            <i style={{ width: `${(value / peak) * 100}%` }} />
          </li>
        ))}
      </ol>
    </section>
  );
}
