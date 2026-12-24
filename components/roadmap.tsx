import type { CSSProperties } from "react";
import { shortDate } from "@/lib/dates";
import type { Milestone } from "@/lib/milestones";

/** The milestones in order. Each lights up as the scroll reaches it. */
export function Roadmap({ milestones }: { milestones: Milestone[] }) {
  return (
    <ol className="roadmap" style={{ "--n": milestones.length } as CSSProperties}>
      {milestones.map(({ id, date, title, detail, url }, i) => (
        <li key={id} style={{ "--i": i } as CSSProperties}>
          <time dateTime={date}>{shortDate(date)}</time>
          <h3>{url ? <a href={url}>{title}</a> : title}</h3>
          {detail && <p title={detail}>{detail}</p>}
        </li>
      ))}
    </ol>
  );
}
