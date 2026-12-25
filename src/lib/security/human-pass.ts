import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { HUMAN_FOR_SECONDS } from "@/constants";

const sign = (until: string) =>
  createHmac("sha256", process.env.TURNSTILE_SECRET ?? "")
    .update(`human:${until}`)
    .digest("base64url");

export function createPass(now = Date.now()): string {
  const until = String(now + HUMAN_FOR_SECONDS * 1000);
  return `${until}.${sign(until)}`;
}

export function isPassValid(pass: string | undefined, now = Date.now()) {
  const [until, signature] = pass?.split(".") ?? [];
  if (!process.env.TURNSTILE_SECRET || !until || !signature) return false;
  const [given, expected] = [Buffer.from(signature), Buffer.from(sign(until))];
  return (
    given.length === expected.length &&
    timingSafeEqual(given, expected) &&
    Number(until) > now
  );
}
