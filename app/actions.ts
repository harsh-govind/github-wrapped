"use server";

import { redirect } from "next/navigation";
import { parseUsername } from "@/lib/username";

export type LookupState = { error: string; value: string } | null;

export async function lookUp(_: LookupState, form: FormData): Promise<LookupState> {
  const value = String(form.get("profile") ?? "").slice(0, 300);
  const username = parseUsername(value);
  if (!username) {
    return {
      value,
      error: value.trim()
        ? "That doesn’t look like a GitHub profile. Try github.com/name."
        : "Enter a GitHub profile link or username.",
    };
  }
  redirect(`/${username}/${new Date().getUTCFullYear()}`);
}
