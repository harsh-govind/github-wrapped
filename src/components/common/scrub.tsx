"use client";

import { useEffect, useRef } from "react";
import { STILL_QUERY } from "@/constants";
import type { ScrubItem, ScrubProps } from "@/types";

const items = new Set<ScrubItem>();
let frame = 0;
let last = 0;

function target({ node, pinned }: ScrubItem): number {
  if (
    !pinned &&
    innerHeight + scrollY >= document.documentElement.scrollHeight - 2
  )
    return 1;
  const box = node.getBoundingClientRect();
  const lead = innerHeight * 0.6;
  const raw = pinned
    ? (lead - box.top) / Math.max(1, box.height - innerHeight + lead)
    : (innerHeight - box.top) / (innerHeight * 0.75);
  return Math.min(1, Math.max(0, raw));
}

function tick(now: number) {
  const blend = 1 - Math.exp(-Math.min(60, now - last) / 90);
  last = now;
  let moving = false;
  const goals = [...items].map((item) => [item, target(item)] as const);
  for (const [item, goal] of goals) {
    const gap = goal - item.value;
    if (Math.abs(gap) < 0.0005) {
      if (gap === 0) continue;
      item.value = goal;
    } else {
      item.value += gap * blend;
      moving = true;
    }
    item.node.style.setProperty("--p", item.value.toFixed(4));
  }
  frame = moving ? requestAnimationFrame(tick) : 0;
}

function wake() {
  if (frame) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

export function Scrub({ children, className, id, pinned = false }: ScrubProps) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = root.current;
    if (!node || matchMedia(STILL_QUERY).matches) return;
    const item: ScrubItem = { node, pinned, value: 0 };
    item.value = target(item);
    node.style.setProperty("--p", item.value.toFixed(4));
    items.add(item);
    if (items.size === 1) {
      addEventListener("scroll", wake, { passive: true });
      addEventListener("resize", wake);
    }
    return () => {
      items.delete(item);
      if (items.size === 0) {
        removeEventListener("scroll", wake);
        removeEventListener("resize", wake);
      }
    };
  }, [pinned]);
  return (
    <section ref={root} id={id} className={className}>
      {children}
    </section>
  );
}
