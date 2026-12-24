"use server";

import { redirect } from "next/navigation";

import { parseUsername } from "@/lib/github/username";
import type { CompareState } from "@/types";

export async function compare(
  _: CompareState,
  form: FormData,
): Promise<CompareState> {
  const [a, b] = ["a", "b"].map((name) =>
    String(form.get(name) ?? "").slice(0, 300),
  );
  const [first, second] = [parseUsername(a), parseUsername(b)];
  if (!first || !second) return { a, b, error: "Enter two GitHub usernames." };
  if (first.toLowerCase() === second.toLowerCase()) {
    return { a, b, error: "Those are the same person. Pick someone else." };
  }
  redirect(`/compare/${first}/${second}`);
}
