import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import {
  APP_HOST,
  APP_NAME,
  LEVELS,
  LOGO_CELLS,
  LOGO_CELL_SIZE,
  SEO_TITLE,
  SHARE_IMAGE,
  YEAR,
} from "@/constants";

export const alt = SEO_TITLE;
export const size = SHARE_IMAGE;
export const contentType = "image/png";

const asset = (name: string) => readFile(join(process.cwd(), "assets", name));
const noise = (i: number) => {
  const value = Math.sin(i * 127.1) * 43758.5453;
  return value - Math.floor(value);
};
const shade = (i: number) => LEVELS[Math.floor(noise(i + 1) * LEVELS.length)];

export default async function OpenGraphImage() {
  const [bold, medium] = await Promise.all([
    asset("geist-sans-latin-600-normal.woff"),
    asset("geist-sans-latin-500-normal.woff"),
  ]);
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 64,
        background: "#000000",
        color: "#f4f4f5",
        fontFamily: "Geist",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", fontSize: 32 }}>
        <svg width="44" height="44" viewBox="0 0 24 24">
          {LOGO_CELLS.map(({ x, y, color }) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={LOGO_CELL_SIZE}
              height={LOGO_CELL_SIZE}
              rx="1.7"
              fill={color}
            />
          ))}
        </svg>
        <span style={{ marginLeft: 16, fontWeight: 600 }}>{APP_NAME}</span>
        <span style={{ marginLeft: "auto", color: "#8d8d96" }}>{APP_HOST}</span>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontWeight: 600,
          fontSize: 132,
          lineHeight: 0.98,
          letterSpacing: -8,
        }}
      >
        <span>Your {YEAR}</span>
        <span style={{ paddingLeft: 90 }}>on GitHub.</span>
      </div>
      <svg width="1072" height="140" viewBox="0 0 536 70">
        {Array.from({ length: 53 * 7 }, (_, i) => (
          <rect
            key={i}
            x={Math.floor(i / 7) * 10.1}
            y={(i % 7) * 10}
            width="8.2"
            height="8.2"
            rx="1.8"
            fill={shade(i)}
          />
        ))}
      </svg>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Geist", data: bold, weight: 600 },
        { name: "Geist", data: medium, weight: 500 },
      ],
    },
  );
}
