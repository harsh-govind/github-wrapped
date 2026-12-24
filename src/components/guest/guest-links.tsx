"use client";

import Link from "next/link";

import { ShareLink } from "@/components/share/share-link";
import { useGuest } from "@/hooks/use-guest";

export function GuestLinks() {
  const { me } = useGuest();
  if (!me) return null;
  return (
    <>
      <Link href={`/${me}`} prefetch={false}>
        My recap
      </Link>
      <ShareLink login={me} />
    </>
  );
}
