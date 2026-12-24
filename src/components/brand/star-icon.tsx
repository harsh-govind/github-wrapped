import { STAR_PATH } from "@/constants";
import type { LogoProps } from "@/types";

export function StarIcon({ size = 16 }: LogoProps) {
  return (
    <svg
      className="star-icon"
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={STAR_PATH} />
    </svg>
  );
}
