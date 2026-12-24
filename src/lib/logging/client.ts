import type { LogKind } from "@/types";

export function trackEvent(kind: LogKind, detail?: string) {
  void fetch("/api/event", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, detail, path: location.pathname }),
  }).catch(() => {});
}
