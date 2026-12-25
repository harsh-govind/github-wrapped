import { findBadges } from "@/lib/recap/badges";
import { findRounds } from "@/lib/compare/rounds";
import { raceRecord } from "@/lib/leaderboard/data";
import { loadYear } from "@/lib/recap/data";

export async function loadVersus(a: string, b: string) {
  const [left, right] = await Promise.all([loadYear(a), loadYear(b)]);
  if (!left.ok) return { ok: false, failed: a, reason: left.reason } as const;
  if (!right.ok) return { ok: false, failed: b, reason: right.reason } as const;
  const [first, second] = await Promise.all(
    [left.data, right.data].map(async (data) => {
      const { login } = data.profile;
      return {
        data,
        badges: findBadges({ ...data, login, race: await raceRecord(login) }),
      };
    }),
  );
  return {
    ok: true,
    a: first.data,
    b: second.data,
    unsaved: [left, right].flatMap(({ isSaved, data }) =>
      isSaved ? [] : [data],
    ),
    rounds: findRounds(first, second),
  } as const;
}
