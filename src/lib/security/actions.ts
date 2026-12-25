"use server";

import { cookies, headers } from "next/headers";

import { HUMAN_COOKIE, HUMAN_FOR_SECONDS } from "@/constants";
import { createPass } from "@/lib/security/human-pass";
import { verifyTurnstile } from "@/lib/security/turnstile";

export async function confirmHuman(token: string): Promise<boolean> {
  const forwarded = (await headers()).get("x-forwarded-for");
  const address = forwarded?.split(",")[0].trim() ?? null;
  if (!(await verifyTurnstile(token, address))) return false;
  (await cookies()).set(HUMAN_COOKIE, createPass(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: HUMAN_FOR_SECONDS,
  });
  return true;
}
