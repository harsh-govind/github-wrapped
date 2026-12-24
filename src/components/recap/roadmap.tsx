import type { CSSProperties } from "react";
import { shortDate } from "@/lib/utils/dates";
import type { RoadmapProps } from "@/types";

export function Roadmap({ milestones }: RoadmapProps) {
  return (
    <ol
      className="roadmap"
      style={{ "--n": milestones.length } as CSSProperties}
    >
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
