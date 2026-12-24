import Link from "next/link";
import { connection } from "next/server";

import { Avatar } from "@/components/common/avatar";
import { boardVersion } from "@/lib/leaderboard/cached";
import { featuredDevelopers } from "@/lib/marketing/data";
import { number } from "@/lib/utils/dates";

export async function Featured() {
  await connection();
  const developers = await featuredDevelopers(await boardVersion());
  return (
    <ul className="featured">
      {developers.map(({ id, login, known, count, shape }) => {
        const peak = Math.max(1, ...shape);
        return (
          <li key={id}>
            <Link href={`/${login}`} prefetch={false}>
              <Avatar id={id} size={44} />
              <strong>{login}</strong>
              <small>{known}</small>
              <span className="row-shape" aria-hidden="true">
                {shape.map((value, i) => (
                  <i
                    key={i}
                    style={{
                      height: `${value ? Math.max(8, (value / peak) * 100) : 0}%`,
                    }}
                  />
                ))}
              </span>
              <b>{number(count)}</b>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
