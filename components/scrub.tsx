"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Item = { node: HTMLElement; pinned: boolean; value: number };
const items = new Set<Item>();
let frame = 0;
let last = 0;

/** Where an element is in its scroll, 0 to 1. Pinned ones run until they let go. */
function target({ node, pinned }: Item): number {
  // At the very end nothing can scroll further, so whatever is on screen has arrived.
  if (!pinned && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return 1;
  const box = node.getBoundingClientRect();
  const lead = innerHeight * 0.6; // pinned scenes start moving as they come into view, not once they stick
  const raw = pinned ? (lead - box.top) / Math.max(1, box.height - innerHeight + lead) : (innerHeight - box.top) / (innerHeight * 0.75);
  return Math.min(1, Math.max(0, raw));
}

/** One loop for the page. Values ease towards the scroll position, which gives things some weight. */
function tick(now: number) {
  const blend = 1 - Math.exp(-Math.min(60, now - last) / 90);
  last = now;
  let moving = false;
  const goals = [...items].map((item) => [item, target(item)] as const); // read everything, then write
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

/** Gives its content `--p`, from 0 to 1 as it scrolls into place. The styles decide what that moves. */
export function Scrub({ children, className, id, pinned = false }: { children: ReactNode; className?: string; id?: string; pinned?: boolean }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = root.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const item: Item = { node, pinned, value: 0 };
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
  return <section ref={root} id={id} className={className}>{children}</section>;
}
