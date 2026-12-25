"use client";

import { useEffect } from "react";

import { identify } from "@/lib/analytics/client";
import type { AnalyticsIdentityProps } from "@/types";

export function AnalyticsIdentity({ person }: AnalyticsIdentityProps) {
  const { id, login, name } = person ?? {};
  useEffect(() => {
    identify(
      id !== undefined && login && name !== undefined
        ? { id, login, name }
        : null,
    );
  }, [id, login, name]);
  return null;
}
