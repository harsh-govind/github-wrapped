export const CLARITY_ID = "zydr78t246";

export const POSTHOG_KEY = "phc_xCsCAVcu3qiHH2jHe6rp5B8y95FU9zC2hg5whMesLrWV";

export const POSTHOG_PROXY_PATH = "/ingest";

export const POSTHOG_INGEST_HOST = "https://us.i.posthog.com";

export const POSTHOG_ASSETS_HOST = "https://us-assets.i.posthog.com";

export const POSTHOG_UI_HOST = "https://us.posthog.com";

export const POSTHOG_DEFAULTS = "2026-08-30";

export const ANALYTICS_IDLE_TIMEOUT = 4_000;

export const ANALYTICS_EVENTS = {
  profileLookedUp: "profile_looked_up",
  recapOpened: "recap_opened",
  recapProblem: "recap_problem",
  filmSceneReached: "film_scene_reached",
  filmFinished: "film_finished",
  videoPlayed: "video_played",
  videoShapeChanged: "video_shape_changed",
  videoStarted: "video_render_started",
  videoCancelled: "video_render_cancelled",
  videoFailed: "video_render_failed",
  videoRetried: "video_render_retried",
  videoMade: "video_made",
  videoShared: "video_shared",
  cardColorChanged: "card_color_changed",
  cardShapeChanged: "card_shape_changed",
  cardCopied: "card_copied",
  cardDownloaded: "card_downloaded",
  shareOpened: "share_dialog_opened",
  cardShared: "card_shared",
  compareSubmitted: "compare_submitted",
  compareOpened: "compare_opened",
  leaderboardOpened: "leaderboard_opened",
  questionOpened: "question_opened",
  globeSpun: "globe_spun",
  markedAsMe: "marked_as_me",
  starNudgeShown: "star_nudge_shown",
  starNudgeDismissed: "star_nudge_dismissed",
  starClicked: "star_clicked",
  signInClicked: "sign_in_clicked",
  humanCheckPassed: "human_check_passed",
  humanCheckFailed: "human_check_failed",
  refreshClicked: "refresh_clicked",
} as const;
