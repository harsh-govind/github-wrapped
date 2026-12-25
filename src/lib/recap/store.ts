import "server-only";

import { cache } from "react";

import { YEAR } from "@/constants";
import { prisma } from "@/lib/db/prisma";
import { recordDeveloper } from "@/lib/leaderboard/sync";
import type { RecapParts, SavedRecap, Year } from "@/types";

export const readRecap = cache(
  async (username: string): Promise<SavedRecap | null> => {
    const recap = await prisma.recap.findFirst({
      where: { year: YEAR, developer: { loginKey: username.toLowerCase() } },
      orderBy: { savedAt: "desc" },
    });
    if (!recap) return null;
    return {
      parts: recap.data as unknown as RecapParts,
      savedAt: recap.savedAt,
    };
  },
);

const slim = ({ profile, days, repos, pulls, commits }: Year): RecapParts => ({
  profile,
  days,
  pulls,
  commits,
  repos:
    repos?.map((repo) => ({
      ...repo,
      description: repo.createdAt.startsWith(`${YEAR}-`)
        ? (repo.description?.slice(0, 200) ?? null)
        : null,
    })) ?? null,
});

export async function rememberRecap(
  year: Year,
  isForced = false,
): Promise<void> {
  const { id, login, name, kind } = year.profile;
  if (id === null || kind !== "User") return;
  await recordDeveloper({ id, login, name }, year.days, isForced);
  if (!(await prisma.developer.count({ where: { id } }))) return;
  const saved = { year: YEAR, data: slim(year), savedAt: new Date() };
  await prisma.recap.upsert({
    where: { developerId: id },
    create: { developerId: id, ...saved },
    update: saved,
  });
}
