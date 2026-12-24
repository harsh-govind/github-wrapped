import { GITHUB_MARK } from "@/lib/github-mark";

export function GitHubMark({ size = 20 }: { size?: number }) {
  return (
    <svg className="github-mark" viewBox="0 0 16 16" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d={GITHUB_MARK} />
    </svg>
  );
}
