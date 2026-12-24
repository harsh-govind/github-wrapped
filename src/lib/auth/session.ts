import "server-only";

import { headers } from "next/headers";
import { cache } from "react";

import { getAuth, isAuthConfigured } from "@/lib/auth/auth";
import type { Person } from "@/types";

export const currentMember = cache(async (): Promise<Person | null> => {
  const requestHeaders = await headers();
  if (!isAuthConfigured() || !requestHeaders.get("cookie")) return null;
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { githubId, login, name } = session.user;
  return { id: githubId, login, name };
});
