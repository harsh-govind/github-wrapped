import type { ANALYTICS_EVENTS } from "@/constants";
import type { Person } from "@/types";

export type AnalyticsEvent =
  (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

export type AnalyticsProperties = Record<
  string,
  string | number | boolean | null | undefined
>;

export type AnalyticsIdentityProps = { person: Person | null };

export type TrackViewProps = {
  event: AnalyticsEvent;
  properties?: AnalyticsProperties;
};
