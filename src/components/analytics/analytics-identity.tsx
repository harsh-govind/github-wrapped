"use client";

import { useEffect } from "react";

import { useConsent } from "@/hooks/use-consent";
import { identify } from "@/lib/analytics/client";
import type { AnalyticsIdentityProps } from "@/types";

export function AnalyticsIdentity({ person }: AnalyticsIdentityProps) {
  const { id, login, name } = person ?? {};
  const { isAllowed } = useConsent();
  useEffect(() => {
    if (!isAllowed) return;
    identify(
      id !== undefined && login && name !== undefined
        ? { id, login, name }
        : null,
    );
  }, [id, login, name, isAllowed]);
  return null;
}
