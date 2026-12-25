"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { number } from "@/lib/utils/dates";
import { countryFlag, countryName } from "@/lib/live/country";
import type { LiveState } from "@/types";
import { CHECK_IN_EVERY, LIVE_COUNTRIES, PAGES } from "@/constants";

let state: LiveState | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useLive = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => null,
  );

let tab = "";
function tabId() {
  if (tab) return tab;
  try {
    tab = sessionStorage.getItem("tab") ?? "";
  } catch {}
  if (!tab) {
    tab = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    try {
      sessionStorage.setItem("tab", tab);
    } catch {}
  }
  return tab;
}

async function checkIn(isWatching: boolean, signal: AbortSignal) {
  try {
    const response = await fetch("/api/live", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: tabId(),
        zone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
        isWatching,
      }),
    });
    if (!response.ok) return;
    state = await response.json();
    for (const listener of listeners) listener();
  } catch {}
}

export function LiveStrip() {
  const live = useLive();
  const [, first, ...rest] = usePathname().split("/");
  const isWatching = Boolean(first) && rest.length === 0 && !PAGES.has(first);

  useEffect(() => {
    const leaving = new AbortController();
    const beat = () => {
      if (!document.hidden) void checkIn(isWatching, leaving.signal);
    };
    beat();
    const soon = setTimeout(beat, 5000);
    const timer = setInterval(beat, CHECK_IN_EVERY);
    document.addEventListener("visibilitychange", beat);
    return () => {
      leaving.abort();
      clearTimeout(soon);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, [isWatching]);

  const countries = [
    ...new Set(
      live?.places.filter(({ now }) => now > 0).map(({ country }) => country),
    ),
  ];
  const here = Math.max(1, live?.here ?? 1);
  return (
    <aside className="live" aria-label="Live">
      <div>
        {live && (
          <>
            <p>
              <i aria-hidden="true" />
              <b>{number(here)}</b> {here === 1 ? "person" : "people"} here now
              {live.watching > 0 && (
                <span>
                  , <b>{number(live.watching)}</b> watching a recap
                </span>
              )}
            </p>
            {countries.length > 0 && (
              <p className="live-countries">
                From{" "}
                {countries.slice(0, LIVE_COUNTRIES).map((code) => (
                  <span
                    key={code}
                    className="flag"
                    role="img"
                    aria-label={countryName(code)}
                    title={countryName(code)}
                  >
                    {countryFlag(code)}
                  </span>
                ))}
                {countries.length > LIVE_COUNTRIES &&
                  `+${countries.length - LIVE_COUNTRIES}`}
              </p>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
