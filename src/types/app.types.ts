export type AppEnv = "local" | "preview" | "production";

import type { ReactNode } from "react";

export type GitHubMarkProps = { size?: number };

export type XMarkProps = { size?: number };

export type AvatarProps = { id: number; size: number };

export type BarsProps = {
  title: string;
  note: string;
  rows: { label: string; value: number; url?: string }[];
};

export type PagerProps = {
  page: number;
  pages: number;
  href: (page: number) => string;
  label: string;
};

export type ScrubItem = { node: HTMLElement; pinned: boolean; value: number };

export type ScrubProps = {
  children: ReactNode;
  className?: string;
  id?: string;
  pinned?: boolean;
};

export type MenuProps = { label: ReactNode; children: ReactNode };

export type LogoProps = { size?: number };

export type StarLinkProps = { className?: string; children: ReactNode };

export type JsonLdProps = { data: object };

export type ErrorStateProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export type RecapPageProps = PageProps<"/[username]">;

export type VersusPageProps = PageProps<"/compare/[a]/[b]">;

export type LeaderboardPageProps = PageProps<"/leaderboard/[[...slug]]">;

export type SignInButtonProps = {
  className: string;
  place: "header" | "profile";
  children: ReactNode;
};
