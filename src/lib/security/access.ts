import "server-only";

import { cookies } from "next/headers";

import { HUMAN_COOKIE } from "@/constants";
import { currentMember } from "@/lib/auth/session";
import { isUsername } from "@/lib/github/username";
import { readRecap } from "@/lib/recap/store";
import { isPassValid } from "@/lib/security/human-pass";
import { isTurnstileOn } from "@/lib/security/turnstile";

export async function needsHumanCheck(...usernames: string[]) {
  if (!isTurnstileOn()) return false;
  const saved = await Promise.all(
    usernames.filter(isUsername).map((username) => readRecap(username)),
  );
  if (saved.every(Boolean)) return false;
  if (isPassValid((await cookies()).get(HUMAN_COOKIE)?.value)) return false;
  return !(await currentMember());
}
