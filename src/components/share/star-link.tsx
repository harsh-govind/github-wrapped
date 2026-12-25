"use client";

import { ANALYTICS_EVENTS, REPOSITORY_URL } from "@/constants";
import { StarIcon } from "@/components/brand/star-icon";
import { trackEvent } from "@/lib/logging/client";
import type { StarLinkProps } from "@/types";
import { track } from "@/lib/analytics/client";

export function StarLink({ className, children }: StarLinkProps) {
  return (
    <a
      className={className}
      href={REPOSITORY_URL}
      target="_blank"
      rel="noopener"
      onClick={() => {
        track(ANALYTICS_EVENTS.starClicked);
        trackEvent("star_clicked");
      }}
    >
      <StarIcon /> {children}
    </a>
  );
}
