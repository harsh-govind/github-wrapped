import type { CSSProperties } from "react";
import { number } from "@/lib/utils/dates";
import { seal } from "@/lib/recap/seal";
import type { SceneExtraProps } from "@/types";

export function SceneExtra({
  extra,
  progress,
  upright,
  unit,
}: SceneExtraProps) {
  const enter = (i: number): CSSProperties => {
    if (!progress) return { animationDelay: `${180 + i * 70}ms` };
    const t = progress(i);
    return {
      animation: "none",
      opacity: Math.min(1, t * 1.5),
      transform: `translateY(calc(${1 - t} * 46 * var(--u)))`,
    };
  };
  const root = { ...(unit ? { "--u": `${unit}px` } : {}) } as CSSProperties;
  if (extra.kind === "badges") {
    return (
      <ul
        className="extra extra-badges"
        data-upright={upright || undefined}
        style={root}
        aria-hidden="true"
      >
        {extra.badges.map(({ id, family, level, value, unit: name }, i) => {
          const t = progress?.(i);
          return (
            <li
              key={id}
              style={
                t === undefined
                  ? enter(i)
                  : {
                      animation: "none",
                      opacity: Math.min(1, t * 1.6),
                      transform: `scale(${0.4 + t * 0.6}) rotate(${(1 - t) * -50}deg)`,
                    }
              }
            >
              <div>
                <svg
                  viewBox="0 0 100 100"
                  fill="none"
                  stroke="#6df0a8"
                  strokeWidth="0.5"
                >
                  {seal(family, level).flatMap(({ path, copies, turn }, band) =>
                    Array.from({ length: copies }, (_, copy) => (
                      <path
                        key={`${band}-${copy}`}
                        d={path}
                        transform={`rotate(${turn * copy} 50 50)`}
                      />
                    )),
                  )}
                </svg>
                <b>{number(value)}</b>
              </div>
              <span>{name}</span>
            </li>
          );
        })}
      </ul>
    );
  }
  const peak = Math.max(1, ...extra.rows.map((row) => row.value));
  return (
    <ol
      className="extra extra-rows"
      data-upright={upright || undefined}
      style={root}
      aria-hidden="true"
    >
      {extra.rows.map(({ label, value }, i) => (
        <li
          key={label}
          data-best={value === peak || undefined}
          style={enter(i)}
        >
          <span>{label}</span>
          <b>{number(value)}</b>
          <i
            style={{
              width: `${(value / peak) * 100 * (progress?.(i + 2) ?? 1)}%`,
            }}
          />
        </li>
      ))}
    </ol>
  );
}
