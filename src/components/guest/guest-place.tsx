"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useGuest } from "@/hooks/use-guest";
import { number, plural } from "@/lib/utils/dates";
import type { GuestPlace as Place, GuestPlaceProps } from "@/types";

export function GuestPlace({ period, date }: GuestPlaceProps) {
  const { me } = useGuest();
  const [mine, setMine] = useState<Place>(null);
  useEffect(() => {
    if (!me) return;
    const leaving = new AbortController();
    const query = new URLSearchParams({ login: me, period, date });
    fetch(`/api/place?${query}`, { signal: leaving.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then(setMine)
      .catch(() => {});
    return () => leaving.abort();
  }, [me, period, date]);
  if (!me || !mine) return null;
  return (
    <p className="your-place">
      You’re <b>#{number(mine.place)}</b> with{" "}
      {plural(mine.count, "contribution")}.{" "}
      <Link href={`/${mine.login}`} prefetch={false}>
        See your recap
      </Link>
    </p>
  );
}
