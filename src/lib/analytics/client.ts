import type { PostHog } from "posthog-js";

import {
  ANALYTICS_IDLE_TIMEOUT,
  PAGES,
  POSTHOG_DEFAULTS,
  POSTHOG_KEY,
  POSTHOG_PROXY_PATH,
  POSTHOG_UI_HOST,
} from "@/constants";
import { getConsent, saveConsent } from "@/lib/analytics/consent";
import type { AnalyticsEvent, AnalyticsProperties, Person } from "@/types";

let loading: Promise<PostHog> | null = null;

export const isAnalyticsOn = () =>
  typeof window !== "undefined" && getConsent().isAllowed;

const analyticsId = ({ id }: Pick<Person, "id">) => `github:${id}`;

function pageKind(pathname: string) {
  const [, first, second] = pathname.split("/");
  if (!first) return "home";
  if (PAGES.has(first)) return second ? `${first}_detail` : first;
  return "recap";
}

function load(): Promise<PostHog> {
  loading ??= import("posthog-js").then(({ default: posthog }) => {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_PROXY_PATH,
      ui_host: POSTHOG_UI_HOST,
      defaults: POSTHOG_DEFAULTS,
      person_profiles: "identified_only",
      respect_dnt: true,
      capture_pageview: "history_change",
      capture_pageleave: true,
      autocapture: true,
      capture_heatmaps: true,
      capture_dead_clicks: true,
      capture_exceptions: true,
      capture_performance: { web_vitals: true, network_timing: false },
      advanced_disable_feature_flags: true,
      disable_surveys: true,
      session_recording: {
        maskAllInputs: true,
        recordHeaders: false,
        recordBody: false,
      },
      before_send: (event) => {
        if (!isAnalyticsOn()) return null;
        if (event) event.properties.page_kind = pageKind(location.pathname);
        return event;
      },
    });
    return posthog;
  });
  return loading;
}

const withAnalytics = (use: (posthog: PostHog) => void) => {
  if (!isAnalyticsOn()) return;
  load()
    .then(use)
    .catch(() => {});
};

export function startAnalytics() {
  if (!isAnalyticsOn()) return;
  const start = () => withAnalytics(() => {});
  if ("requestIdleCallback" in window) {
    requestIdleCallback(start, { timeout: ANALYTICS_IDLE_TIMEOUT });
  } else {
    setTimeout(start, ANALYTICS_IDLE_TIMEOUT);
  }
}

export function allowAnalytics() {
  saveConsent("granted");
  startAnalytics();
}

export async function refuseAnalytics() {
  const wasOn = isAnalyticsOn();
  saveConsent("denied");
  if (!wasOn) return;
  window.clarity?.("consent", false);
  const posthog = await loading?.catch(() => null);
  posthog?.stopSessionRecording();
  posthog?.set_config({ disable_persistence: true });
  location.reload();
}

export function track(event: AnalyticsEvent, properties?: AnalyticsProperties) {
  const timestamp = new Date();
  withAnalytics((posthog) => posthog.capture(event, properties, { timestamp }));
}

export function trackError(error: Error, properties?: AnalyticsProperties) {
  withAnalytics((posthog) => posthog.captureException(error, properties));
}

export function identify(person: Person | null) {
  withAnalytics((posthog) => {
    const isKnown = posthog.get_property("$user_state") === "identified";
    if (!person) {
      if (isKnown) posthog.reset();
      return;
    }
    posthog.identify(analyticsId(person), {
      login: person.login,
      name: person.name,
    });
  });
}
