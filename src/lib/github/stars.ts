import "server-only";

import { cacheLife } from "next/cache";

import { REPOSITORY } from "@/constants";
import { api } from "@/lib/github/client";

export async function getStars(): Promise<number | null> {
  "use cache";
  try {
    const repository = await api<{
      stargazers_count: number;
      private: boolean;
    }>(`/repos/${REPOSITORY}`);
    cacheLife("hours");
    return repository.private ? null : repository.stargazers_count;
  } catch {
    cacheLife({ stale: 60, revalidate: 300, expire: 900 });
    return null;
  }
}
