import { number } from "@/lib/utils/dates";
import type { BarsProps } from "@/types";

export function Bars({ title, note, rows }: BarsProps) {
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
