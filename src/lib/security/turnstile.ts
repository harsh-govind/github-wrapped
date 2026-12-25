import "server-only";

import {
  TURNSTILE_ACTION,
  TURNSTILE_TIMEOUT,
  TURNSTILE_TOKEN_LIMIT,
  TURNSTILE_VERIFY_URL,
} from "@/constants";
import type { TurnstileResult } from "@/types";

export const isTurnstileOn = () => Boolean(process.env.TURNSTILE_SECRET);

export const allowedHostnames = () =>
  new Set(
    (process.env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((hostname) => hostname.trim())
      .filter(Boolean),
  );

export async function verifyTurnstile(
  token: unknown,
  address: string | null,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET;
  const hostnames = allowedHostnames();
  if (
    !secret ||
    hostnames.size === 0 ||
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > TURNSTILE_TOKEN_LIMIT
  ) {
    return false;
  }
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT),
      body: new URLSearchParams({
        secret,
        response: token,
        ...(address ? { remoteip: address } : {}),
      }),
    });
    if (!response.ok) return false;
    const result = (await response.json()) as TurnstileResult;
    return (
      result.success === true &&
      result.action === TURNSTILE_ACTION &&
      hostnames.has(result.hostname ?? "")
    );
  } catch {
    return false;
  }
}
