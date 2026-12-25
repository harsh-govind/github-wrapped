import Link from "next/link";
import { connection } from "next/server";

import { Avatar } from "@/components/common/avatar";
import { WALL_MINIMUM } from "@/constants";
import { boardVersion } from "@/lib/leaderboard/cached";
import { wallOfDevelopers } from "@/lib/marketing/data";
import { number } from "@/lib/utils/dates";
import type { WallProps } from "@/types";

export async function Wall() {
  await connection();
  const developers = await wallOfDevelopers(await boardVersion());
  if (developers.length < WALL_MINIMUM) {
    return <div className="wall" aria-hidden="true" />;
  }
  const half = Math.ceil(developers.length / 2);
  return (
    <section className="wall" aria-label="Developers on the leaderboard">
      <Lane rows={developers.slice(0, half)} />
      <Lane rows={developers.slice(half)} />
    </section>
  );
}

function Lane({ rows }: WallProps) {
  return (
    <div className="lane">
      {[false, true].map((isCopy) => (
        <ul key={String(isCopy)} aria-hidden={isCopy || undefined}>
          {rows.map(({ id, login, count }) => (
            <li key={id}>
              <Link
                href={`/${login}`}
                prefetch={false}
                tabIndex={isCopy ? -1 : undefined}
              >
                <Avatar id={id} size={36} />
                <span>
                  <b>{login}</b>
                  {number(count)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
