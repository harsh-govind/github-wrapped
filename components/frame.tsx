import type { ReactNode } from "react";

/** The one framed panel on a screen: hairline border, corner ticks and a faint glow. */
export function Frame({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ? `frame ${className}` : "frame"}>{children}</div>;
}
