"use client";

import dynamic from "next/dynamic";
import type { StudioProps } from "./studio";

/** The video tools are heavy, so they load on their own, after the page. */
const Studio = dynamic(() => import("./studio"), { ssr: false, loading: () => <div className="studio"><div className="screen" /></div> });

export function LazyStudio(props: StudioProps) {
  return <Studio {...props} />;
}
