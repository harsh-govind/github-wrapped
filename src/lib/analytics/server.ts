import "server-only";

import { PostHog } from "posthog-node";

import { APP_ORIGIN, POSTHOG_INGEST_HOST, POSTHOG_KEY } from "@/constants";
import { APP_URL } from "@/lib/app-url";
import { appEnv } from "@/lib/env";
import type { AnalyticsProperties } from "@/types";

const globalForAnalytics = globalThis as unknown as { posthog?: PostHog };

function analytics(): PostHog | null {
  if (appEnv() !== "production" || APP_URL !== APP_ORIGIN) return null;
  globalForAnalytics.posthog ??= new PostHog(POSTHOG_KEY, {
    host: POSTHOG_INGEST_HOST,
  });
  return globalForAnalytics.posthog;
}

const owner = (actorId?: number) =>
  actorId === undefined
    ? { distinctId: "server", isPerson: false }
    : { distinctId: `github:${actorId}`, isPerson: true };

export async function trackOnServer(
  event: string,
  actorId: number | undefined,
  properties: AnalyticsProperties,
) {
  const { distinctId, isPerson } = owner(actorId);
  await analytics()
    ?.captureImmediate({
      distinctId,
      event,
      properties: {
        ...properties,
        source: "server",
        $process_person_profile: isPerson,
      },
    })
    .catch(() => {});
}

export async function trackServerError(
  error: unknown,
  properties: AnalyticsProperties,
) {
  await analytics()
    ?.captureExceptionImmediate(error, {
      properties: { ...properties, source: "server" },
    })
    .catch(() => {});
}
