import { number } from "@/lib/dates";

type Bar = { label: string; value: number; tick?: string; name?: string };

/** Vertical bars. Labels the tallest only; the rest show on hover and to screen readers. */
export function Columns({ bars, unit }: { bars: Bar[]; unit: string }) {
  const peak = Math.max(1, ...bars.map((bar) => bar.value));
  const top = bars.findIndex((bar) => bar.value === peak);
  return (
    <ol className="columns">
      {bars.map((bar, i) => (
        <li key={bar.label} data-top={i === top || undefined}>
          <span className="column-plot">
            <span className="column-bar" style={{ height: `${(bar.value / peak) * 100}%` }}>
              <span className="column-value">{number(bar.value)}</span>
            </span>
          </span>
          <span className="column-tick" aria-hidden="true">{bar.tick ?? bar.label}</span>
          <span className="sr-only">{bar.name ?? bar.label}: {number(bar.value)} {unit}</span>
        </li>
      ))}
    </ol>
  );
}

/** Horizontal bars with the value at the end of each row. */
export function Rows({ rows }: { rows: { label: string; value: number; url?: string }[] }) {
  const peak = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ol className="rows">
      {rows.map((row) => (
        <li key={row.label}>
          <span className="row-label">{row.url ? <a href={row.url}>{row.label}</a> : row.label}</span>
          <span className="row-value">{number(row.value)}</span>
          <span className="row-track"><span style={{ width: `${(row.value / peak) * 100}%` }} /></span>
        </li>
      ))}
    </ol>
  );
}
