import { isUsername } from "@/lib/github/username";
import { boardVersion, cachedRanking } from "@/lib/leaderboard/cached";
import { findDeveloper } from "@/lib/leaderboard/data";
import { isPeriod } from "@/lib/leaderboard/periods";
import { isDay } from "@/lib/utils/dates";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const login = query.get("login") ?? "";
  const period = query.get("period") ?? "";
  const date = query.get("date") ?? "";
  if (!isUsername(login) || !isPeriod(period) || !isDay(date)) {
    return new Response(null, { status: 400 });
  }
  const developer = await findDeveloper(login);
  if (!developer) return Response.json(null);
  const version = await boardVersion();
  const { me } = await cachedRanking(version, period, date, 1, 1, developer.id);
  return Response.json(
    me && { login: me.login, place: me.place, count: me.count },
  );
}
