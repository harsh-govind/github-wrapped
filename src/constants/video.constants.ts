export const VIDEO_FONT = "var(--font-sans), sans-serif";

export const FPS = 30;

export const BAR = 2;

export const SCENE_BARS: Partial<Record<string, number>> = {
  open: 2,
  total: 2,
  active: 1,
  streak: 1,
  burst: 2,
  month: 1,
  weekday: 2,
  hour: 1,
  projects: 2,
  languages: 1,
  pulls: 1,
  badges: 2,
  grid: 2,
};

export const END_BARS = 2;

export const VIDEO_SHAPES = {
  wide: { width: 1920, height: 1080 },
  tall: { width: 1080, height: 1350 },
};

export const SAMPLE_RATE = 48_000;

export const BEAT = BAR / 4;

export const CHORDS = [
  [54, 61, 64, 68, 73],
  [50, 57, 62, 66, 69],
  [57, 61, 64, 69, 71],
  [52, 59, 64, 68, 71],
];

export const ROOTS = [30, 38, 33, 28];

export const PLAY_ANYWAY_AFTER = 8_000;
// A healthy frame takes well under a second; a stalled one never finishes.
export const VIDEO_FRAME_TIMEOUT = 30_000;

export const PREPARE_MARGIN = "300% 0px";

export const MUSIC_PART_SECONDS = 2 * BAR;

export const MUSIC_TAIL_SECONDS = 4;
