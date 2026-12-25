import "server-only";

import { after } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { logEvent } from "@/lib/logging/discord";
import type { Person } from "@/types";

export async function joinLeaderboard({ id, login, name }: Person) {
  const loginKey = login.toLowerCase();
  const known = await prisma.developer.findUnique({
    where: { id },
    select: { joinedAt: true, commitScopeAt: true, login: true },
  });
  const joinedAt = known?.joinedAt ?? new Date();
  await prisma.$transaction([
    prisma.hiddenDeveloper.deleteMany({ where: { id } }),
    prisma.developer.upsert({
      where: { id },
      create: { id, login, loginKey, name, joinedAt },
      update: {
        login,
        loginKey,
        name,
        joinedAt,
        commitScopeAt: known?.login === login ? known.commitScopeAt : null,
      },
    }),
  ]);
  after(async () =>
    logEvent({
      kind: known?.joinedAt ? "signed_in" : "signed_up",
      actorId: id,
      login,
      fields: {
        Name: name,
        "Listed before": known ? "Yes" : "No",
        "Signed-in members": await prisma.developer.count({
          where: { joinedAt: { not: null } },
        }),
        "On the leaderboard": await prisma.developer.count(),
      },
    }),
  );
}
