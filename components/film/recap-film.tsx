"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { number } from "@/lib/dates";
import type { Scene } from "@/lib/scenes";

const YearStage = dynamic(() => import("./year-stage"), { ssr: false });

/** How long a scene holds before the next one. */
const HOLD = 4600;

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

type Props = { scenes: Scene[]; offset: number; levels: number[]; counts: number[]; hours: number[] | null };

export function RecapFilm({ scenes, offset, levels, counts, hours }: Props) {
  const still = useStill();
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const last = scenes.length - 1;
  const paused = held || still || !onScreen;
  const scene = scenes[index];

  const go = useCallback((to: number) => setIndex(Math.min(last, Math.max(0, to))), [last]);

  // Off screen, the film stops and the graphics card rests.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.15 });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!onScreen) return;
    const press = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).matches("input, textarea")) return;
      if (event.key === "ArrowRight") setIndex((i) => Math.min(last, i + 1));
      if (event.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [onScreen, last]);

  return (
    <section ref={root} className="film" aria-label="Recap film" data-paused={paused || undefined}>
      <div className="film-stage" aria-hidden="true">
        <YearStage levels={levels} offset={offset} counts={counts} hours={hours} scenes={scenes} index={index} running={onScreen} still={still} />
      </div>
      <button type="button" className="film-half" aria-label="Previous scene" disabled={index === 0} onClick={() => go(index - 1)} />
      <button type="button" className="film-half" aria-label="Next scene" disabled={index === last} onClick={() => go(index + 1)} />

      <div className="film-words" key={scene.id}>
        <p className="film-big">{typeof scene.big === "number" ? <CountUp to={scene.big} still={still} /> : scene.big}</p>
        <p className="film-line">{scene.line}</p>
        {index === last && scene.id === "grid" && (
          <p className="film-end">
            <a className="button" href="#share">Get the card</a>
            <button type="button" className="button quiet" onClick={() => go(0)}>Watch again</button>
          </p>
        )}
      </div>

      <div className="film-bar">
        <ol aria-label="Scenes">
          {scenes.map((s, i) => (
            <li key={s.id}>
              <button type="button" aria-label={`Scene ${i + 1}`} aria-current={i === index || undefined} onClick={() => go(i)}>
                <i
                  data-state={i < index ? "done" : i === index ? "now" : undefined}
                  style={{ animationDuration: `${HOLD}ms` }}
                  onAnimationEnd={() => go(index + 1)}
                />
              </button>
            </li>
          ))}
        </ol>
        {!still && index < last && <button type="button" onClick={() => setHeld(!held)}>{held ? "Play" : "Pause"}</button>}
        {index < last && <a href="#share">Skip</a>}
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
      const t = Math.min(1, (now - start) / 1500);
      if (node.current) node.current.textContent = number(Math.round(to * (1 - (1 - t) ** 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, still]);
  return <span ref={node}>{number(to)}</span>;
}
