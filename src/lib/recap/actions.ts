"use server";

import { redirect } from "next/navigation";
import { parseUsername } from "@/lib/github/username";
import type { LookupState } from "@/types";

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
