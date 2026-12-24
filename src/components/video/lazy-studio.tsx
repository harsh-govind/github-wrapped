"use client";

import dynamic from "next/dynamic";
import type { StudioProps } from "@/types";

const Studio = dynamic(() => import("@/components/video/studio"), {
  ssr: false,
  loading: () => (
    <div className="studio">
      <div className="screen" />
    </div>
  ),
});

export function LazyStudio(props: StudioProps) {
  return <Studio {...props} />;
}
