"use client";

import { REPOSITORY_URL } from "@/constants";
import { StarIcon } from "@/components/brand/star-icon";
import { trackEvent } from "@/lib/logging/client";
import type { StarLinkProps } from "@/types";

export function StarLink({ className, children }: StarLinkProps) {
  return (
    <a
      className={className}
      href={REPOSITORY_URL}
      target="_blank"
      rel="noopener"
      onClick={() => trackEvent("star_clicked")}
    >
      <StarIcon /> {children}
    </a>
  );
}
