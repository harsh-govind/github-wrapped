export type ConsentChoice = "granted" | "denied";

export type Consent = { isAllowed: boolean; isAsking: boolean };

declare global {
  interface Window {
    clarity?: (method: string, ...values: unknown[]) => void;
  }
}
