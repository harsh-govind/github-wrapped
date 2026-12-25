"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

import { LogoMark } from "@/components/brand/logo";
import {
  ANALYTICS_EVENTS,
  TURNSTILE_ACTION,
  TURNSTILE_SCRIPT,
  TURNSTILE_SITE_KEY,
} from "@/constants";
import { track } from "@/lib/analytics/client";
import { confirmHuman } from "@/lib/security/actions";

export function HumanCheck() {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const fail = useCallback(() => {
    setHasFailed(true);
    track(ANALYTICS_EVENTS.humanCheckFailed);
  }, []);

  const show = useCallback(() => {
    if (!box.current || !window.turnstile || widget.current) return;
    widget.current = window.turnstile.render(box.current, {
      sitekey: TURNSTILE_SITE_KEY,
      action: TURNSTILE_ACTION,
      theme: "dark",
      appearance: "interaction-only",
      callback: async (token) => {
        const isHuman = await confirmHuman(token).catch(() => false);
        if (!isHuman) return fail();
        track(ANALYTICS_EVENTS.humanCheckPassed);
        router.refresh();
      },
      "error-callback": fail,
    });
  }, [fail, router]);

  useEffect(() => {
    show();
    return () => {
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, [show]);

  function retry() {
    setHasFailed(false);
    if (widget.current) window.turnstile?.reset(widget.current);
    else show();
  }

  return (
    <main className="loading human-check">
      <Script src={TURNSTILE_SCRIPT} onReady={show} onError={fail} />
      <LogoMark size={56} />
      <p role="status">
        {hasFailed
          ? "We couldn’t check that you’re a person."
          : "One quick check, then your film."}
      </p>
      <div ref={box} />
      {hasFailed && (
        <button type="button" className="button" onClick={retry}>
          Try again
        </button>
      )}
    </main>
  );
}
