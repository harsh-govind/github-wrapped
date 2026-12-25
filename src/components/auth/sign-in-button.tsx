"use client";

import { GitHubMark } from "@/components/brand/github-mark";
import { ANALYTICS_EVENTS } from "@/constants";
import { track } from "@/lib/analytics/client";
import type { SignInButtonProps } from "@/types";

export function SignInButton({
  className,
  place,
  children,
}: SignInButtonProps) {
  return (
    <button
      className={className}
      onClick={() => track(ANALYTICS_EVENTS.signInClicked, { place })}
    >
      <GitHubMark size={place === "header" ? 20 : 16} /> {children}
    </button>
  );
}
