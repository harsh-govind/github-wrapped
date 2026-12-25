"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { PROFILE_PATH_PATTERN, SIGN_IN_ERROR_URL } from "@/constants";
import { getAuth, isAuthConfigured } from "@/lib/auth/auth";
import { currentMember } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { logEvent } from "@/lib/logging/discord";

export async function signIn(form: FormData) {
  const page = String(form.get("page") ?? "");
  const callbackURL = PROFILE_PATH_PATTERN.test(page) ? page : "/";
  if (!isAuthConfigured()) redirect("/?signin=setup");
  const { url } = await getAuth().api.signInSocial({
    headers: await headers(),
    body: {
      provider: "github",
      callbackURL,
      errorCallbackURL: SIGN_IN_ERROR_URL,
    },
  });
  redirect(url ?? SIGN_IN_ERROR_URL);
}

export async function signOut() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/");
}

export async function leave() {
  const me = await currentMember();
  if (me) {
    const { id, login } = me;
    await getAuth().api.signOut({ headers: await headers() });
    await prisma.$transaction([
      prisma.hiddenDeveloper.upsert({
        where: { id },
        create: { id },
        update: {},
      }),
      prisma.contribution.deleteMany({ where: { developerId: id } }),
      prisma.commit.deleteMany({ where: { developerId: id } }),
      prisma.pastYear.deleteMany({ where: { developerId: id } }),
      prisma.developer.deleteMany({ where: { id } }),
      prisma.user.deleteMany({ where: { githubId: id } }),
    ]);
    after(() => logEvent({ kind: "left", actorId: id, login }));
  }
  redirect("/");
}
