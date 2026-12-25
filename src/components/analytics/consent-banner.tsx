"use client";

import Link from "next/link";

import { useConsent } from "@/hooks/use-consent";
import { allowAnalytics, refuseAnalytics } from "@/lib/analytics/client";

export function ConsentBanner() {
  const { isAsking } = useConsent();
  if (!isAsking) return null;
  return (
    <aside className="nudge consent" aria-label="Cookies">
      <p>
        <b>Can we record your visit?</b> PostHog and Microsoft Clarity use
        cookies to show us what works and what breaks.{" "}
        <Link href="/policy">Read the policy</Link>
      </p>
      <span>
        <button
          type="button"
          className="button quiet"
          onClick={refuseAnalytics}
        >
          No thanks
        </button>
        <button type="button" className="button quiet" onClick={allowAnalytics}>
          Allow
        </button>
      </span>
    </aside>
  );
}
