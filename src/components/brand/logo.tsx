import { APP_NAME, LOGO_CELLS, LOGO_CELL_SIZE } from "@/constants";
import type { LogoProps } from "@/types";

export function LogoMark({ size = 22 }: LogoProps) {
  return (
    <svg
      className="logo-mark"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
    >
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
  );
}

export function Logo({ size }: LogoProps) {
  return (
    <>
      <LogoMark size={size} />
      <span>{APP_NAME}</span>
    </>
  );
}
