/** Block characters for the terminal, one per value. */
export function sparkline(values: number[]): string {
  const blocks = " ▁▂▃▄▅▆▇█";
  const peak = Math.max(1, ...values);
  return values.map((value) => blocks[value ? 1 + Math.round((value / peak) * 7) : 0]).join("");
}
