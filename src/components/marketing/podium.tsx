import Link from "next/link";
import { connection } from "next/server";

import { Avatar } from "@/components/common/avatar";
import { YEAR } from "@/constants";
import { boardVersion, cachedRanking } from "@/lib/leaderboard/cached";
import { number } from "@/lib/utils/dates";
import { currentDay } from "@/lib/utils/edition";

export async function Podium() {
  await connection();
  const version = await boardVersion();
  const { items } = await cachedRanking(version, "year", currentDay(), 1, 3);
  return (
    <aside className="winners" aria-label={`Top of ${YEAR}`}>
      <ol>
        {[0, 1, 2].map((i) => {
          const row = items[i];
          return (
            <li key={i} data-step={i + 1}>
              {i === 0 && <Crown />}
              {row ? (
                <Link href={`/${row.login}`} prefetch={false}>
                  <Avatar id={row.id} size={i === 0 ? 92 : 68} />
                  <strong>{row.login}</strong>
                </Link>
              ) : (
                <a href="#profile">
                  <span className="vacant" />
                  <strong>Open spot</strong>
                </a>
              )}
              <div>
                <b>{row?.place ?? i + 1}</b>
                {row && (
                  <span>
                    {number(row.count)}
                    <small>contributions</small>
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="actions">
        <Link className="button quiet" href="/leaderboard">
          See the leaderboard
        </Link>
      </p>
    </aside>
  );
}

function Crown() {
  return (
    <svg
      className="crown"
      viewBox="0 0 48 34"
      width="46"
      height="33"
      aria-hidden="true"
    >
      <path d="M5 30 1.5 9.5a2 2 0 0 1 3.2-1.9L14 15 22.300 2.400a2 2 0 0 1 3.400 0L34 15l9.300-7.400a2 2 0 0 1 3.200 1.900L43 30a3 3 0 0 1-3 2.500H8A3 3 0 0 1 5 30Z" />
    </svg>
  );
}
