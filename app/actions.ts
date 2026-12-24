"use server";

import { redirect } from "next/navigation";
import { currentMember, endSession } from "@/lib/auth";
import { db } from "@/lib/db";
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
        : "Enter a GitHub username or profile link.",
    };
  }
  redirect(`/${username}`);
}

export async function signOut() {
  await endSession();
  redirect("/");
}

/** Removes the signed-in member and everything stored about them. */
export async function leave() {
  const me = await currentMember();
  if (me) {
    await endSession();
    await (await db()).batch([
      { sql: "delete from contributions where member_id = ?", args: [me.id] },
      { sql: "delete from calendars where member_id = ?", args: [me.id] },
      { sql: "delete from sessions where member_id = ?", args: [me.id] },
      { sql: "delete from commits where member_id = ?", args: [me.id] },
      { sql: "delete from members where id = ?", args: [me.id] },
    ], "write");
  }
  redirect("/");
}
