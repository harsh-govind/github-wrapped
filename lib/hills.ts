import { daysInYear } from "./dates";
import type { Stats } from "./milestones";

/**
 * Weekly totals as a filled ridge, in a 1000 x 100 box with the baseline at y = 100.
 * Curve handles are horizontal, so the ridge never rises above or dips below real values.
 */
export function hillPath(weeks: Stats["weeks"], year: number, peak: number): string {
  if (weeks.length === 0) return "";
  const width = 1000 / (daysInYear(year) / 7);
  const points = weeks.map((week, i) => ({
    x: Math.min((i + 0.5) * width, 1000),
    y: 100 - (peak ? (week.count / peak) * 100 : 0),
  }));
  const last = points[points.length - 1];
  const end = Math.min(weeks.length * width, 1000);
  let path = `M0,100 L0,${points[0].y.toFixed(1)} L${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const middle = ((a.x + b.x) / 2).toFixed(1);
    path += ` C${middle},${a.y.toFixed(1)} ${middle},${b.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  }
  return `${path} L${end.toFixed(1)},${last.y.toFixed(1)} L${end.toFixed(1)},100 Z`;
}
