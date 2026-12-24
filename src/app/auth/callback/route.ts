import { cookies } from "next/headers";
import { after, NextResponse, type NextRequest } from "next/server";
import { api } from "@/lib/github/client";
import { authConfigured, siteOrigin, startSession } from "@/lib/auth/session";
import { dayOf } from "@/lib/utils/dates";
import { db } from "@/lib/db/client";
import { syncNewcomer } from "@/lib/leaderboard/sync";

export async function GET(request: NextRequest) {
  const origin = siteOrigin(request);
  const jar = await cookies();
  const expected = jar.get("recap_state")?.value;
  jar.delete({ name: "recap_state", path: "/auth" });

  const query = request.nextUrl.searchParams;
  const code = query.get("code");
  if (query.get("error") === "access_denied")
    return NextResponse.redirect(`${origin}/?signin=cancelled`);
  if (
    !authConfigured() ||
    !code ||
    !expected ||
    query.get("state") !== expected
  ) {
    return NextResponse.redirect(`${origin}/?signin=failed`);
  }

  let user: { id: number; login: string; name: string | null };
  let auth: string;
  try {
    const response = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: `${origin}/auth/callback`,
        }),
        signal: AbortSignal.timeout(15_000),
      },
    );
    const { access_token: token } = (await response.json()) as {
      access_token?: string;
    };
    if (!token) throw new Error("GitHub returned no access token");
    auth = `Bearer ${token}`;
    user = await api("/user", auth);
    if (!user.id) throw new Error("GitHub returned no user");
  } catch (error) {
    console.error("Sign-in failed:", error);
    return NextResponse.redirect(`${origin}/?signin=failed`);
  }

  await (
    await db()
  ).batch(
    [
      { sql: "delete from hidden where id = ?", args: [user.id] },
      {
        sql: `insert into members (id, login, name, joined_at) values (?, ?, ?, ?)
          on conflict (id) do update set login = excluded.login, name = excluded.name,
            joined_at = case when joined_at = 0 then excluded.joined_at else joined_at end,
            scope_at = case when login = excluded.login then scope_at else 0 end`,
        args: [
          user.id,
          user.login,
          user.name?.trim() || user.login,
          Date.now(),
        ],
      },
    ],
    "write",
  );
  await startSession(user.id, origin.startsWith("https:"));

  after(() =>
    syncNewcomer(user.id, `${dayOf(Date.now()).slice(0, 7)}-01`, auth),
  );
  return NextResponse.redirect(`${origin}/`);
}
