import type { Scene } from "./scenes.ts";

/** The video's timing. Everything lands on a bar of the music: 120 beats a minute, two seconds a bar. */
export const FPS = 30;
export const BAR = 2;

const BARS: Partial<Record<string, number>> = {
  open: 2, total: 2, active: 1, streak: 1, burst: 2, month: 1, weekday: 2, hour: 1, projects: 2, languages: 1, pulls: 1, badges: 2, grid: 2,
};
const END = 2;

export type Cut = { id: string; start: number; end: number };
export type Edit = { scenes: Scene[]; cuts: Cut[]; seconds: number };

/** The scenes worth a video, with the time each one starts and stops. The last cut is the end card. */
export function edit(all: Scene[]): Edit {
  const scenes = all.filter(({ id }) => BARS[id]);
  const cuts: Cut[] = [];
  let at = 0;
  for (const { id } of scenes) {
    const end = at + BARS[id]! * BAR;
    cuts.push({ id, start: at, end });
    at = end;
  }
  cuts.push({ id: "end", start: at, end: at + END * BAR });
  return { scenes, cuts, seconds: at + END * BAR };
}

export const SHAPES = { wide: { width: 1920, height: 1080 }, tall: { width: 1080, height: 1350 } };
export type Shape = keyof typeof SHAPES;
