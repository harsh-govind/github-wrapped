import type { GitHubMarkProps } from "@/types";
import { GITHUB_MARK } from "@/constants";

export function GitHubMark({ size = 20 }: GitHubMarkProps) {
  return (
    <svg
      className="github-mark"
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={GITHUB_MARK} />
    </svg>
  );
}
