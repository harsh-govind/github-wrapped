"use client";

import dynamic from "next/dynamic";
import {
  type CSSProperties,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { number } from "@/lib/utils/dates";
import { SceneExtra } from "@/components/film/scene-extra";
import { StageGuard } from "@/components/film/stage-guard";
import type { CountUpProps, RecapFilmProps } from "@/types";
import { track } from "@/lib/analytics/client";
import { ANALYTICS_EVENTS } from "@/constants";

const YearStage = dynamic(() => import("@/components/film/year-stage"), {
  ssr: false,
});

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

export function RecapFilm({ scenes, offset, levels, counts }: RecapFilmProps) {
  const still = useStill();
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [onScreen, setOnScreen] = useState(true);
  const [hasStage, setHasStage] = useState(true);
  const scene = scenes[index];
  const furthest = useRef(0);

  useEffect(() => {
    if (index <= furthest.current) return;
    furthest.current = index;
    const isLast = index === scenes.length - 1;
    track(ANALYTICS_EVENTS.filmSceneReached, {
      scene: scenes[index].id,
      number: index + 1,
      of: scenes.length,
    });
    if (isLast) track(ANALYTICS_EVENTS.filmFinished, { scenes: index + 1 });
  }, [index, scenes]);

  useEffect(() => {
    let queued = 0;
    const measure = () => {
      queued = 0;
      const box = root.current?.getBoundingClientRect();
      if (!box) return;
      const progress = -box.top / Math.max(1, box.height - innerHeight);
      setIndex(
        Math.min(
          scenes.length - 1,
          Math.max(0, Math.floor(progress * scenes.length)),
        ),
      );
      setOnScreen(box.bottom > 0);
    };
    const queue = () => {
      queued ||= requestAnimationFrame(measure);
    };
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
    <section
      ref={root}
      className="film"
      aria-label="Recap film"
      style={{ "--scenes": scenes.length } as CSSProperties}
    >
      <div className="film-pin">
        <div className="film-stage" aria-hidden="true">
          {hasStage && (
            <StageGuard onFail={() => setHasStage(false)}>
              <YearStage
                levels={levels}
                offset={offset}
                counts={counts}
                scenes={scenes}
                index={index}
                running={onScreen}
                still={still}
                onLost={() => setHasStage(false)}
              />
            </StageGuard>
          )}
        </div>
        <div className="film-words" key={scene.id} aria-hidden="true">
          <p className="film-big">
            {typeof scene.big === "number" ? (
              <CountUp to={scene.big} still={still} />
            ) : (
              scene.big
            )}
          </p>
          <p className="film-line">{scene.line}</p>
        </div>
        {scene.extra && (
          <SceneExtra key={`${scene.id}-extra`} extra={scene.extra} />
        )}
        <ul className="sr-only">
          {scenes.map((s) => (
            <li key={s.id}>
              {typeof s.big === "number" ? number(s.big) : s.big} {s.line}
            </li>
          ))}
        </ul>
        <p className="film-foot">
          <span className="film-hint" data-gone={index > 0 || undefined}>
            Scroll
          </span>
          <span className="film-links">
            <a href="#video">Get the video</a> <a href="#card">Get the card</a>
          </span>
        </p>
      </div>
    </section>
  );
}

function CountUp({ to, still }: CountUpProps) {
  const node = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (still) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      if (node.current)
        node.current.textContent = number(Math.round(to * (1 - (1 - t) ** 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, still]);
  return <span ref={node}>{number(to)}</span>;
}
