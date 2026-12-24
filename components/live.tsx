"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { number } from "@/lib/dates";
import type { Live } from "@/lib/live";
import { PAGES } from "@/lib/pages";
import type { Place } from "@/lib/zones";
import { Avatar } from "./avatar";

export type LiveState = Live & { you: Place | null };

const EVERY = 20_000;
let state: LiveState | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** The state of the site as of the last check-in. Null until the first one. */
export const useLive = () => useSyncExternalStore(subscribe, () => state, () => null);

let tab = "";
/** A random name for this tab. It goes away with the tab. */
function tabId() {
  if (tab) return tab;
  try { tab = sessionStorage.getItem("tab") ?? ""; } catch {}
  if (!tab) {
    tab = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, "0")).join("");
    try { sessionStorage.setItem("tab", tab); } catch {}
  }
  return tab;
}

async function checkIn(login: string | null, signal: AbortSignal) {
  try {
    const response = await fetch("/api/live", {
      method: "POST", signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: tabId(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "", login }),
    });
    if (!response.ok) return;
    state = await response.json();
    for (const listener of listeners) listener();
  } catch {
    // Offline or moving on. The next one will do.
  }
}

export const ago = (seconds: number) =>
  seconds < 60 ? "just now" : seconds < 3600 ? `${Math.floor(seconds / 60)} min ago`
    : seconds < 86_400 ? `${Math.floor(seconds / 3600)} h ago` : `${Math.floor(seconds / 86_400)} d ago`;

/** The line above everything: who is here at this moment. Also what keeps this tab counted. */
export function LiveStrip() {
  const live = useLive();
  const [, first, ...rest] = usePathname().split("/");
  const login = first && rest.length === 0 && !PAGES.has(first) ? first : null;

  useEffect(() => {
    const leaving = new AbortController();
    const beat = () => { if (!document.hidden) void checkIn(login, leaving.signal); };
    beat();
    // A recap that was just opened is on the list a moment later.
    const soon = setTimeout(beat, 5000);
    const timer = setInterval(beat, EVERY);
    document.addEventListener("visibilitychange", beat);
    return () => {
      leaving.abort();
      clearTimeout(soon);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, [login]);

  const latest = live?.latest[0];
  const here = Math.max(1, live?.here ?? 1); // whoever reads this is here
  return (
    <aside className="live" aria-label="Live">
      <div>
        {live && (
          <>
            <p>
              <i aria-hidden="true" />
              <b>{number(here)}</b> {here === 1 ? "person" : "people"} here now
              {live.watching > 0 && <span>, <b>{number(live.watching)}</b> watching a recap</span>}
            </p>
            {latest && (
              <Link key={latest.login} href={`/${latest.login}`} prefetch={false}>
                <span className="live-label">Latest recap</span> <Avatar id={latest.id} size={18} /> <b>{latest.login}</b> <span>{ago(latest.secondsAgo)}</span>
              </Link>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
