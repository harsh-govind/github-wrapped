import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { dayOf } from "./dates.ts";
import { db } from "./db.ts";
import { isUsername } from "./username.ts";

/**
 * Share cards carry a QR code that proves their numbers came from this site. The numbers
 * themselves are in the code, signed, so nothing about the person has to be stored.
 */
export type Snapshot = {
  login: string; year: number; total: number; activeDays: number; streak: number; best: number;
  /** The day the card was made. */
  issued: string;
};

let secret: Promise<string> | null = null;

/** Made once and kept in the database, so cards still verify after a restart. */
function cardSecret(): Promise<string> {
  secret ??= (async () => {
    const client = await db();
    await client.execute({
      sql: "insert or ignore into settings (key, value) values ('card_secret', ?)",
      args: [randomBytes(32).toString("base64url")],
    });
    const { rows } = await client.execute("select value from settings where key = 'card_secret'");
    return String(rows[0].value);
  })().catch((error) => {
    secret = null;
    throw error;
  });
  return secret;
}

const EPOCH = Date.parse("2020-01-01T00:00:00Z") / 86_400_000;
const sign = async (body: string) =>
  createHmac("sha256", await cardSecret()).update(body).digest().subarray(0, 12).toString("base64url");

export async function encodeCard({ login, year, total, activeDays, streak, best, issued }: Snapshot): Promise<string> {
  const numbers = [total, activeDays, streak, best, Date.parse(issued) / 86_400_000 - EPOCH].map((n) => n.toString(36));
  const body = [login.toLowerCase(), year, ...numbers].join(".");
  return `${body}.${await sign(body)}`;
}

/** The numbers a card was issued with, or null if it was altered or never ours. */
export async function decodeCard(code: string): Promise<Snapshot | null> {
  const at = code.lastIndexOf(".");
  const body = code.slice(0, at);
  const parts = body.split(".");
  if (at < 0 || parts.length !== 7 || !isUsername(parts[0])) return null;
  const given = Buffer.from(code.slice(at + 1));
  const expected = Buffer.from(await sign(body));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const [total, activeDays, streak, best, issued] = parts.slice(2).map((part) => parseInt(part, 36));
  return {
    login: parts[0], year: Number(parts[1]), total, activeDays, streak, best,
    issued: dayOf((issued + EPOCH) * 86_400_000),
  };
}
