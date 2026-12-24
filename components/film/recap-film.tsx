"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { number } from "@/lib/dates";
import type { Scene } from "@/lib/scenes";
import { SceneExtra } from "./scene-extra";

const YearStage = dynamic(() => import("./year-stage"), { ssr: false });

const motion = "(prefers-reduced-motion: reduce)";
const useStill = () =>
  useSyncExternalStore(
    (notify) => {
      const query = matchMedia(motion);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => matchMedia(motion).matches,
    () => false,
  );

type Props = { scenes: Scene[]; offset: number; levels: number[]; counts: number[] };

/** The film stays pinned while you scroll, and the scroll moves it from scene to scene. */
export function RecapFilm({ scenes, offset, levels, counts }: Props) {
  const still = useStill();
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [onScreen, setOnScreen] = useState(true);
  const scene = scenes[index];

  useEffect(() => {
    let queued = 0;
    const measure = () => {
      queued = 0;
      const box = root.current?.getBoundingClientRect();
      if (!box) return;
      const progress = -box.top / Math.max(1, box.height - innerHeight);
      setIndex(Math.min(scenes.length - 1, Math.max(0, Math.floor(progress * scenes.length))));
      setOnScreen(box.bottom > 0); // past it, the graphics card rests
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
  }, [scenes.length]);

  return (
    <section ref={root} className="film" aria-label="Recap film" style={{ height: `${scenes.length * 62 + 100}svh` }}>
      <div className="film-pin">
        <div className="film-stage" aria-hidden="true">
          <YearStage levels={levels} offset={offset} counts={counts} scenes={scenes} index={index} running={onScreen} still={still} />
        </div>
        <div className="film-words" key={scene.id} aria-hidden="true">
          <p className="film-big">{typeof scene.big === "number" ? <CountUp to={scene.big} still={still} /> : scene.big}</p>
          <p className="film-line">{scene.line}</p>
        </div>
        {scene.extra && <SceneExtra key={`${scene.id}-extra`} extra={scene.extra} />}
        <ul className="sr-only">{scenes.map((s) => <li key={s.id}>{typeof s.big === "number" ? number(s.big) : s.big} {s.line}</li>)}</ul>
        <p className="film-foot"><span className="film-hint" data-gone={index > 0 || undefined}>Scroll</span><span className="film-links"><a href="#video">Get the video</a> <a href="#card">Get the card</a></span></p>
      </div>
    </section>
  );
}

function CountUp({ to, still }: { to: number; still: boolean }) {
  const node = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (still) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      if (node.current) node.current.textContent = number(Math.round(to * (1 - (1 - t) ** 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, still]);
  return <span ref={node}>{number(to)}</span>;
}
