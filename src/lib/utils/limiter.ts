import { MINUTE_MS } from "@/constants";

export function createLimiter(perMinute: number) {
  let from = 0;
  let used = 0;
  return () => {
    const now = Date.now();
    if (now - from > MINUTE_MS) {
      from = now;
      used = 0;
    }
    return ++used <= perMinute;
  };
}
