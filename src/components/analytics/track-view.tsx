"use client";

import { useEffect } from "react";

import { track } from "@/lib/analytics/client";
import type { AnalyticsProperties, TrackViewProps } from "@/types";

export function TrackView({ event, properties = {} }: TrackViewProps) {
  const details = JSON.stringify(properties);
  useEffect(() => {
    track(event, JSON.parse(details) as AnalyticsProperties);
  }, [event, details]);
  return null;
}
