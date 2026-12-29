import type { CSSProperties } from "react";

function mess(seed: number): number {
  let hash = Math.imul(seed + 1, 0x9e3779b1);
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

export function scatter(index: number, column: number): CSSProperties {
  const [x, y, turn, size, late] = [0, 1, 2, 3, 4].map((part) =>
    mess(index * 5 + part),
  );
  return {
    "--x": `${(x * 44 - 22).toFixed(1)}vw`,
    "--y": `${(y * 56 - 28).toFixed(1)}svh`,
    "--turn": `${Math.round(turn * 240 - 120)}deg`,
    "--size": (0.6 + size * size * size * 2).toFixed(2),
    "--late": (late * 0.45 + column * 0.0045).toFixed(2),
  } as CSSProperties;
}
