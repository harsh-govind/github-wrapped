"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { parseUsername } from "@/lib/github/username";
import { githubTag, REFRESH_WAIT } from "@/constants";
import { currentMember } from "@/lib/auth/session";
import { logEvent } from "@/lib/logging/discord";
import { refreshYear } from "@/lib/recap/data";
import { readRecap } from "@/lib/recap/store";
import type { LookupState, RefreshState } from "@/types";

export async function lookUp(
  _: LookupState,
  form: FormData,
): Promise<LookupState> {
  const value = String(form.get("profile") ?? "").slice(0, 300);
  const username = parseUsername(value);
  if (!username) {
    return {
      value,
      error: value.trim()
        ? "That doesn’t look like a GitHub profile. Try github.com/name."
        : "Enter a GitHub username or profile link.",
    };
  }
  redirect(`/${username}`);
}

export async function refreshMine(): Promise<RefreshState> {
  const me = await currentMember();
  if (!me) return { message: "Sign in first.", isError: true };
  const saved = await readRecap(me.login);
  if (saved && Date.now() - saved.savedAt.getTime() < REFRESH_WAIT) {
    return { message: "Already up to date.", isError: false };
  }
  updateTag(githubTag(me.login));
  const result = await refreshYear(me.login);
  if (!result.ok || result.isSaved) {
    return {
      message: "GitHub is busy. Try again in a minute.",
      isError: true,
    };
  }
  revalidatePath(`/${me.login}`);
  after(() => logEvent({ kind: "refreshed", actorId: me.id, login: me.login }));
  return { message: "Updated just now.", isError: false };
}
