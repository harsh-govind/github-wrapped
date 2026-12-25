import { APP_HOST, CONSENT_STORAGE_KEY, CONSENT_ZONES } from "@/constants";
import type { Consent, ConsentChoice } from "@/types";

export const NO_CONSENT: Consent = { isAllowed: false, isAsking: false };

const listeners = new Set<() => void>();
let unsaved: ConsentChoice | null = null;
let isReopened = false;
let current = NO_CONSENT;

export const needsConsent = (zone: string | undefined) =>
  !zone ||
  !zone.includes("/") ||
  zone.startsWith("Europe/") ||
  zone.startsWith("Etc/") ||
  CONSENT_ZONES.has(zone);

export function decide(
  choice: ConsentChoice | null,
  zone: string | undefined,
): Consent {
  if (choice) return { isAllowed: choice === "granted", isAsking: false };
  const isAsking = needsConsent(zone);
  return { isAllowed: !isAsking, isAsking };
}

function readChoice(): ConsentChoice | null {
  try {
    const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
    return saved === "granted" || saved === "denied" ? saved : unsaved;
  } catch {
    return unsaved;
  }
}

export function getConsent(): Consent {
  if (location.hostname !== APP_HOST) return NO_CONSENT;
  const next = decide(
    readChoice(),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const isAsking = next.isAsking || isReopened;
  if (current.isAllowed !== next.isAllowed || current.isAsking !== isAsking) {
    current = { isAllowed: next.isAllowed, isAsking };
  }
  return current;
}

const announce = () => {
  for (const listener of listeners) listener();
};

export function saveConsent(choice: ConsentChoice) {
  unsaved = choice;
  isReopened = false;
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {}
  announce();
}

export function reopenConsent() {
  isReopened = true;
  announce();
}

export function subscribeToConsent(listener: () => void) {
  listeners.add(listener);
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}
