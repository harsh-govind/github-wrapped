import type { Rhythm } from "@/types";

function cosine(a: number[], b: number[]) {
  const dot = a.reduce((sum, value, i) => sum + value * b[i], 0);
  const size = (values: number[]) =>
    Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  const length = size(a) * size(b);
  return length ? dot / length : 0;
}

export function likeness(a: Rhythm, b: Rhythm): number {
  const volume = Math.min(a.total, b.total) / Math.max(a.total, b.total);
  return (
    0.45 * cosine(a.months, b.months) +
    0.3 * cosine(a.weekdays, b.weekdays) +
    0.25 * volume
  );
}

export function closestRhythm(mine: Rhythm, others: Rhythm[]) {
  let best: { rhythm: Rhythm; match: number } | null = null;
  for (const rhythm of others) {
    const match = Math.round(likeness(mine, rhythm) * 100);
    if (!best || match > best.match) best = { rhythm, match };
  }
  return best;
}
