"use client";

import { reopenConsent } from "@/lib/analytics/consent";

export function ConsentLink() {
  return (
    <button type="button" onClick={reopenConsent}>
      Cookies
    </button>
  );
}
