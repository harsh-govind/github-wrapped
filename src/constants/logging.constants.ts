import type { LogKind, LogStyle } from "@/types";

export const LOG_STYLES: Record<LogKind, LogStyle> = {
  signed_up: { title: "New sign-up", color: 0x6df0a8 },
  signed_in: { title: "Signed in", color: 0x2fb872 },
  refreshed: { title: "Refreshed their recap", color: 0x2fb872 },
  left: { title: "Left the leaderboard", color: 0xffb454 },
  developer_added: { title: "New on the leaderboard", color: 0x6df0a8 },
  compared: { title: "Compared", color: 0x7aa2ff },
  card_shared: { title: "Card shared on X", color: 0xf4f4f5 },
  card_downloaded: { title: "Card downloaded", color: 0xa1a1aa },
  video_made: { title: "Video made", color: 0xc792ff },
  video_shared: { title: "Video shared on X", color: 0xf4f4f5 },
  star_clicked: { title: "Went to star the repo", color: 0xffd15c },
  rate_limited: { title: "GitHub is limiting requests", color: 0xffb454 },
  client_error: { title: "Error in the browser", color: 0xff5c5c },
  error: { title: "Error", color: 0xff5c5c },
};

export const CLIENT_LOG_KINDS = new Set<LogKind>([
  "card_shared",
  "card_downloaded",
  "video_made",
  "video_shared",
  "star_clicked",
  "client_error",
]);

export const LOG_BATCH_SIZE = 10;

export const LOG_BATCH_DELAY = 700;

export const LOG_REPEAT_AFTER = 5 * 60_000;

export const LOG_QUEUE_LIMIT = 100;

export const EVENTS_PER_MINUTE = 60;

export const LOG_ONCE_KINDS = new Set<LogKind>([
  "error",
  "client_error",
  "rate_limited",
]);
