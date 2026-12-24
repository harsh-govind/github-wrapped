import Image from "next/image";
import type { CSSProperties } from "react";

import { Seal } from "@/components/recap/seal";
import { SAMPLE_CARDS, SAMPLE_SEALS } from "@/constants";

export function Keepsakes() {
  return (
    <div className="keepsakes">
      <div className="fan" aria-hidden="true">
        {SAMPLE_CARDS.map((src, i) => (
          <Image
            key={src}
            src={src}
            width={800}
            height={450}
            alt=""
            style={{ "--i": i - 1 } as CSSProperties}
          />
        ))}
      </div>
      <ul>
        <li>
          <h3>A card in five colours</h3>
          <p>Wide or tall, ready to paste into a post or save as an image.</p>
        </li>
        <li>
          <h3>A video with music</h3>
          <p>44 seconds in full HD, made in your browser. Yours to keep.</p>
        </li>
        <li>
          <h3>Ten badges to earn</h3>
          <div className="seal-row" aria-hidden="true">
            {SAMPLE_SEALS.map(({ family, level, value }) => (
              <Seal
                key={family}
                family={family}
                level={level}
                value={value}
                earned
              />
            ))}
          </div>
        </li>
        <li>
          <h3>Your type, and your twin</h3>
          <p>
            Night Owl or Marathoner? And who else spent the year just like you?
          </p>
        </li>
      </ul>
    </div>
  );
}
