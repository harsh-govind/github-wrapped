"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A dropdown that closes when something in it is chosen, on a click elsewhere, or on Escape. */
export function Menu({ label, children }: { label: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = () => { if (root.current) root.current.open = false; };
    const click = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!root.current?.contains(target) || target.closest("a, button")) close();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !root.current?.open) return;
      close();
      root.current.querySelector("summary")?.focus();
    };
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <details className="account" ref={root}>
      <summary className="boxed">{label}</summary>
      <div>{children}</div>
    </details>
  );
}
