import type { XMarkProps } from "@/types";
import { X_MARK } from "@/constants";

export function XMark({ size = 16 }: XMarkProps) {
  return (
    <svg
      className="x-mark"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={X_MARK} />
    </svg>
  );
}
