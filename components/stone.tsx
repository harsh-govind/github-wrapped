import type { Kind } from "@/lib/milestones";

/** A roadside milestone: painted cap, white face. Size it with font-size. */
export function Stone({ kind, cap, face }: { kind: Kind; cap?: string; face?: string }) {
  return (
    <span className="stone" data-kind={kind} aria-hidden="true">
      <span className="stone-cap">{cap}</span>
      <span className="stone-face">{face}</span>
    </span>
  );
}
