"use client";

import dynamic from "next/dynamic";
import { VideoLoader } from "@/components/video/video-loader";
import type { StudioProps } from "@/types";

const Studio = dynamic(() => import("@/components/video/studio"), {
  ssr: false,
  loading: () => (
    <div className="studio">
      <div className="screen">
        <VideoLoader label="Loading the player" />
      </div>
    </div>
  ),
});

export function LazyStudio(props: StudioProps) {
  return <Studio {...props} />;
}
