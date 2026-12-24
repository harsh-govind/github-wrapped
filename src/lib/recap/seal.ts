import type { Band } from "@/types";

function wave(radius: number, depth: number, petals: number): string {
  const points = Math.max(140, petals * 14);
  let path = "";
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const r = radius + depth * Math.cos(petals * angle);
    path += `${i ? "L" : "M"}${(50 + r * Math.cos(angle)).toFixed(1)} ${(50 + r * Math.sin(angle)).toFixed(1)}`;
  }
  return `${path}Z`;
}

export function seal(family: number, level: number): Band[] {
  const base = 5 + ((family * 3) % 7);
  const outer = base * 2 + level * 2;
  const inner = base + level;
  const band = (
    radius: number,
    depth: number,
    petals: number,
    copies: number,
  ): Band => ({
    path: wave(radius, depth, petals),
    copies,
    turn: 360 / petals / copies,
  });
  return [band(41, 5.5, outer, 5), band(32.5, 4.5, inner, 6)];
}
