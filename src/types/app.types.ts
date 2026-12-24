import { ReactNode } from "react";

export type GitHubMarkProps = { size?: number };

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
