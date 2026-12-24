"use client";

import { useGuest } from "@/hooks/use-guest";
import { updateGuest } from "@/lib/guest/store";
import type { GuestMeProps } from "@/types";

export function GuestMe({ login }: GuestMeProps) {
  const { me } = useGuest();
  const isMe = me?.toLowerCase() === login.toLowerCase();
  return (
    <button
      type="button"
      className="button quiet"
      aria-pressed={isMe}
      onClick={() => updateGuest({ me: isMe ? null : login })}
    >
      {isMe ? "This is me ✓" : "This is me"}
    </button>
  );
}
