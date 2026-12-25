import { useSyncExternalStore } from "react";

import {
  getConsent,
  NO_CONSENT,
  subscribeToConsent,
} from "@/lib/analytics/consent";

export const useConsent = () =>
  useSyncExternalStore(subscribeToConsent, getConsent, () => NO_CONSENT);
