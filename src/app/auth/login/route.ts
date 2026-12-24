import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection, NextResponse } from "next/server";
import { authConfigured, siteOrigin } from "@/lib/auth/session";

export async function GET(request: Request) {
  await connection();
  const origin = siteOrigin(request);
  if (!authConfigured())
    return NextResponse.redirect(`${origin}/?signin=setup`);

  const state = randomBytes(24).toString("base64url");
  (await cookies()).set("recap_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https:"),
    path: "/auth",
    maxAge: 600,
  });
  const query = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID!,
    redirect_uri: `${origin}/auth/callback`,
    state,
  });
  return NextResponse.redirect(
    `https://github.com/login/oauth/authorize?${query}`,
  );
}
