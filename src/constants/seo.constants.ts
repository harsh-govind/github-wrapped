import { APP_NAME, YEAR } from "./app.constants";

export const SEO_TITLE = `${APP_NAME} ${YEAR}: your year on GitHub as a film`;

export const SEO_DESCRIPTION = `Type a GitHub username and watch its ${YEAR} as a short film. Free video with sound, share card, badges, head-to-head comparisons and a leaderboard. No sign-in needed.`;

export const SEO_KEYWORDS = [
  "GitHub wrapped",
  `GitHub wrapped ${YEAR}`,
  "GitHub recap",
  `GitHub recap ${YEAR}`,
  "GitHub year in review",
  "GitHub year in code",
  "GitHub contributions",
  "GitHub stats card",
  "GitHub streak",
  "compare GitHub profiles",
  "GitHub leaderboard",
];

export const CRAWL_DISALLOWED = ["/api/", "/auth/", "/ingest/"];

export const SITEMAP_RECAPS = 2_000;

export const SHARE_IMAGE = { width: 1200, height: 630 };

export const SHARE_IMAGE_PATH = "/opengraph-image";
