import "server-only";

import { cookies, headers } from "next/headers";
import { connection } from "next/server";

import { HUMAN_COOKIE } from "@/constants";
import { currentMember } from "@/lib/auth/session";
import { isUsername } from "@/lib/github/username";
import { readRecap } from "@/lib/recap/store";
import { isPassValid } from "@/lib/security/human-pass";
import { allowedHostnames, isTurnstileOn } from "@/lib/security/turnstile";

async function isLocalPhone() {
  if (process.env.NODE_ENV === "production") return false;
  const host = (await headers()).get("host")?.split(":")[0] ?? "";
  return !allowedHostnames().has(host);
}

export async function needsHumanCheck(...usernames: string[]) {
  await connection();
  if (!isTurnstileOn() || (await isLocalPhone())) return false;
  const saved = await Promise.all(
    usernames.filter(isUsername).map((username) => readRecap(username)),
  );
  if (saved.every(Boolean)) return false;
  if (isPassValid((await cookies()).get(HUMAN_COOKIE)?.value)) return false;
  return !(await currentMember());
}
