import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "./db";
import type { Racer } from "./race";

const COOKIE = "recap_session";
const DAYS = 60;

export const authConfigured = () =>
  Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

/** The site's own address. Set SITE_URL when a proxy hides the real one. */
export const siteOrigin = (request: Request) =>
  process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : new URL(request.url).origin;

// Only the hash is stored, so a leaked database can't be used to sign in as anyone.
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(memberId: number, secure: boolean) {
  const token = randomBytes(32).toString("base64url");
  const client = await db();
  await client.batch([
    { sql: "delete from sessions where expires_at < ?", args: [Date.now()] },
    {
      sql: "insert into sessions (token_hash, member_id, expires_at) values (?, ?, ?)",
      args: [hash(token), memberId, Date.now() + DAYS * 86_400_000],
    },
  ], "write");
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await (await db()).execute({ sql: "delete from sessions where token_hash = ?", args: [hash(token)] });
  }
  jar.delete(COOKIE);
}

export const currentMember = cache(async (): Promise<Racer | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await connection(); // the expiry check needs the real time
  const { rows } = await (await db()).execute({
    sql: `select m.id, m.login, m.name from sessions s join members m on m.id = s.member_id
          where s.token_hash = ? and s.expires_at > ?`,
    args: [hash(token), Date.now()],
  });
  const [row] = rows;
  return row ? { id: Number(row.id), login: String(row.login), name: String(row.name) } : null;
});
