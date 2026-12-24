"use client";

import { useEffect, useState } from "react";

export const SECTIONS = { film: "Film", card: "Card", roadmap: "Roadmap", badges: "Badges", stats: "Stats" };

/** Links to the sections of the page, marking the one being read. */
export function RecapNav() {
  const [active, setActive] = useState("film");
  useEffect(() => {
    let queued = 0;
    const measure = () => {
      queued = 0;
      const ids = Object.keys(SECTIONS);
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const line = innerHeight * 0.4;
      const reached = ids.findLast((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < line);
      setActive(atEnd && scrollY > 0 ? ids[ids.length - 1] : (reached ?? ids[0]));
    };
    const queue = () => { queued ||= requestAnimationFrame(measure); };
    queue();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(queued);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
    };
  }, []);
  return (
    <nav aria-label="Sections">
      {Object.entries(SECTIONS).map(([id, label]) => (
        <a key={id} href={`#${id}`} aria-current={id === active ? "location" : undefined}>{label}</a>
      ))}
    </nav>
  );
}
