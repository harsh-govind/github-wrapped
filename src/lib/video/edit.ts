import type { Cut, Edit, Scene } from "@/types";
import { BAR, END_BARS, SCENE_BARS } from "@/constants";

export function edit(all: Scene[]): Edit {
  const scenes = all.filter(({ id }) => SCENE_BARS[id]);
  const cuts: Cut[] = [];
  let at = 0;
  for (const { id } of scenes) {
    const end = at + SCENE_BARS[id]! * BAR;
    cuts.push({ id, start: at, end });
    at = end;
  }
  cuts.push({ id: "end", start: at, end: at + END_BARS * BAR });
  return { scenes, cuts, seconds: at + END_BARS * BAR };
}
