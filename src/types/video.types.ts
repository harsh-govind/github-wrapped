import type { Extra, Scene, YearData } from "@/types";
import { VIDEO_SHAPES } from "@/constants";

export type RecapVideoProps = Omit<YearData, "scenes"> & {
  edit: Edit;
  onReady?: () => void;
  sound: string | null;
  host: string;
  person: { name: string; login: string; avatar: string };
  year: number;
  total: number;
  facts: [string, string][];
  time: string;
};

export type WordsProps = {
  scene: Scene;
  opening: boolean;
  unit: number;
  room: number;
  length: number;
};

export type EndProps = Pick<
  RecapVideoProps,
  "person" | "year" | "total" | "facts" | "host" | "time"
> & { unit: number };

export type BesideProps = {
  extra: Extra;
  unit: number;
  upright: boolean;
  length: number;
};

export type CornerProps = {
  person: RecapVideoProps["person"];
  host: string;
  time: string;
  unit: number;
};

export type TimeProps = Pick<CornerProps, "time" | "unit">;

export type StudioProps = Omit<RecapVideoProps, "edit" | "sound"> & {
  scenes: Scene[];
  filename: string;
  post: string;
  poster: string;
};

export type RenderJob =
  | { state: "idle" }
  | { state: "working"; progress: number }
  | { state: "done"; url: string; file: File }
  | { state: "failed"; message: string };

export type VideoStageProps = YearData & {
  cuts: Cut[];
  onReady?: () => void;
};

export type Playback = "idle" | "loading" | "playing";

export type VideoLoaderProps = { label: string };

export type Cut = { id: string; start: number; end: number };

export type Edit = { scenes: Scene[]; cuts: Cut[]; seconds: number };

export type Shape = keyof typeof VIDEO_SHAPES;
