import type { CSSProperties } from "react";
import { LEVELS } from "@/lib/palette";

const COLUMNS = 20;

/** The same scattered start on every visit: a cheap repeatable shuffle. */
const mess = (seed: number) => ((Math.sin(seed * 127.1) * 43758.5453) % 1 + 1) % 1;

/** Loose squares that gather into a contribution graph as `--p` runs. Decoration, not anyone's data. */
export function Tiles() {
  return (
    <div className="tiles" aria-hidden="true">
      {Array.from({ length: COLUMNS * 7 }, (_, i) => {
        const column = Math.floor(i / 7);
        const style = {
          gridArea: `${(i % 7) + 1} / ${column + 1}`, background: LEVELS[1 + Math.floor(mess(i + 7) ** 1.6 * 4)],
          "--x": `${(mess(i + 1) * 44 - 22).toFixed(1)}vw`, "--y": `${(mess(i + 2) * 56 - 28).toFixed(1)}svh`, "--turn": `${Math.round(mess(i + 3) * 240 - 120)}deg`,
          "--size": (0.4 + mess(i + 4) ** 3 * 1.4).toFixed(2), "--late": (mess(i + 5) * 0.45 + column * 0.012).toFixed(2),
        };
        return <i key={i} style={style as CSSProperties} />;
      })}
    </div>
  );
}
