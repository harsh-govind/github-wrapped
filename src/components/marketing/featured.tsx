import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";

import { YEAR } from "@/constants";
import { boardVersion } from "@/lib/leaderboard/cached";
import { featuredDevelopers } from "@/lib/marketing/data";
import { number } from "@/lib/utils/dates";

export async function Featured() {
  await connection();
  const developers = await featuredDevelopers(await boardVersion());
  return (
    <ul className="featured">
      {developers.map(({ login, known, count, shape }) => {
        const peak = Math.max(1, ...shape);
        return (
          <li key={login}>
            <Link href={`/${login}`} prefetch={false}>
              <Image
                className="avatar"
                src={`https://github.com/${login}.png?size=88`}
                width={44}
                height={44}
                alt=""
                unoptimized
              />
              <strong>{login}</strong>
              <small>{known}</small>
              {count > 0 ? (
                <>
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
                </>
              ) : (
                <span className="featured-play">Play {YEAR}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
