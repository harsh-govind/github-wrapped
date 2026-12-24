"use client";

import Link from "next/link";

import { SHARE_EVENT, SHARE_HASH } from "@/constants";
import type { ShareLinkProps } from "@/types";

export function ShareLink({ login }: ShareLinkProps) {
  return (
    <Link
      href={`/${login}${SHARE_HASH}`}
      prefetch={false}
      onClick={(event) => {
        if (location.pathname.toLowerCase() !== `/${login.toLowerCase()}`) {
          return;
        }
        event.preventDefault();
        dispatchEvent(new Event(SHARE_EVENT));
      }}
    >
      Share on X
    </Link>
  );
}
