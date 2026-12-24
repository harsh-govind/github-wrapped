import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection, NextResponse } from "next/server";
import { authConfigured, siteOrigin } from "@/lib/auth";

export async function GET(request: Request) {
  // Without this the answer is worked out once at build time, when the keys may not be there yet.
  await connection();
  const origin = siteOrigin(request);
  if (!authConfigured()) return NextResponse.redirect(`${origin}/?signin=setup`);

  // Echoed back by GitHub, so a sign-in can't be started from another site.
  const state = randomBytes(24).toString("base64url");
  (await cookies()).set("recap_state", state, {
    httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), path: "/auth", maxAge: 600,
  });
  // No scope: this only proves who someone is and grants no access to private data.
  const query = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID!,
    redirect_uri: `${origin}/auth/callback`,
    state,
  });
  return NextResponse.redirect(`https://github.com/login/oauth/authorize?${query}`);
}
