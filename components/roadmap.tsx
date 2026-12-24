import { shortDate } from "@/lib/dates";
import type { Milestone } from "@/lib/milestones";

/** The milestones in order, top to bottom. */
export function Roadmap({ milestones }: { milestones: Milestone[] }) {
  return (
    <ol className="roadmap">
      {milestones.map(({ id, date, title, detail, url }) => (
        <li key={id}>
          <time dateTime={date}>{shortDate(date)}</time>
          <div>
            <h3>{url ? <a href={url}>{title}</a> : title}</h3>
            {detail && <p title={detail}>{detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
