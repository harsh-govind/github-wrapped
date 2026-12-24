"use client";

import Image from "next/image";
import Link from "next/link";

import { useGuest } from "@/hooks/use-guest";

export function RecentLookups() {
  const { recent } = useGuest();
  if (recent.length === 0) return null;
  return (
    <p className="recent">
      <span>Recent</span>
      {recent.slice(0, 4).map((login) => (
        <Link key={login} href={`/${login}`} prefetch={false}>
          <Image
            className="avatar"
            src={`https://github.com/${login}.png?size=48`}
            width={20}
            height={20}
            alt=""
            unoptimized
          />
          {login}
        </Link>
      ))}
    </p>
  );
}
