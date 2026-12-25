"use client";

import { useEffect, useState } from "react";

import { LogoMark } from "@/components/brand/logo";
import { StarLink } from "@/components/share/star-link";
import { ANALYTICS_EVENTS, CHEER_EVENT } from "@/constants";
import { getGuest, updateGuest } from "@/lib/guest/store";
import { track } from "@/lib/analytics/client";

export function StarNudge() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const cheer = () => {
      if (getGuest().starAsked) return;
      timer = setTimeout(() => {
        setOpen(true);
        track(ANALYTICS_EVENTS.starNudgeShown);
      }, 1500);
    };
    addEventListener(CHEER_EVENT, cheer);
    return () => {
      clearTimeout(timer);
      removeEventListener(CHEER_EVENT, cheer);
    };
  }, []);
  if (!open) return null;
  const close = () => {
    updateGuest({ starAsked: true });
    setOpen(false);
  };
  return (
    <aside className="nudge" role="status">
      <LogoMark size={28} />
      <p>
        <b>Like your recap?</b> A star helps other people find it.
      </p>
      <span onClick={close}>
        <StarLink className="button">Star on GitHub</StarLink>
      </span>
      <button
        type="button"
        aria-label="Not now"
        onClick={() => {
          track(ANALYTICS_EVENTS.starNudgeDismissed);
          close();
        }}
      >
        ✕
      </button>
    </aside>
  );
}
