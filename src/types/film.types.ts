import type { ReactNode } from "react";
import type { Extra, Scene } from "@/types";
import { Color } from "three";

export type YearData = {
  levels: number[];
  offset: number;
  counts: number[];
  scenes: Scene[];
};

export type Goal = {
  x: number;
  y: number;
  height: number;
  width: number;
  depth: number;
  color: Color;
  glow: number;
};

export type Graph = {
  columns: number;
  width: number;
  height: number;
  upright: boolean;
};

export type RecapFilmProps = {
  scenes: Scene[];
  offset: number;
  levels: number[];
  counts: number[];
};

export type CountUpProps = { to: number; still: boolean };

export type SceneExtraProps = {
  extra: Extra;
  progress?: (index: number) => number;
  upright?: boolean;
  unit?: number;
};

export type YearStageProps = YearData & {
  index: number;
  running: boolean;
  still: boolean;
  onLost: () => void;
};

export type StageGuardProps = {
  children: ReactNode;
  onFail: () => void;
};

export type StageGuardState = { failed: boolean };
