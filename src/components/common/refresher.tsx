"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function Refresher() {
  const router = useRouter();
  useEffect(() => {
    let tries = 0;
    const timer = setInterval(() => {
      if (tries++ < 30) router.refresh();
      else clearInterval(timer);
    }, 4000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
