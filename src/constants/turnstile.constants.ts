export const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "0x4AAAAAAHAlqSzU4AoMbQ5D";

export const TURNSTILE_SCRIPT =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export const TURNSTILE_ACTION = "profile";

export const TURNSTILE_TOKEN_LIMIT = 2048;

export const TURNSTILE_TIMEOUT = 10_000;

export const HUMAN_COOKIE = "recap_human";

export const HUMAN_FOR_SECONDS = 2 * 60 * 60;
