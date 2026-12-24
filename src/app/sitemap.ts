import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { SITEMAP_RECAPS, YEAR, YEARS } from "@/constants";
import { absoluteUrl } from "@/lib/app-url";
import { prisma } from "@/lib/db/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const developers = await prisma.developer.findMany({
    orderBy: { viewedAt: { sort: "desc", nulls: "last" } },
    take: SITEMAP_RECAPS,
    select: { login: true, calendarReadAt: true },
  });
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    {
      url: absoluteUrl("/leaderboard"),
      changeFrequency: "daily",
      priority: 0.9,
    },
    { url: absoluteUrl("/compare"), changeFrequency: "monthly", priority: 0.7 },
    ...YEARS.filter((year) => year !== YEAR).map((year) => ({
      url: absoluteUrl(`/leaderboard/${year}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...developers.map(({ login, calendarReadAt }) => ({
      url: absoluteUrl(`/${login}`),
      lastModified: calendarReadAt ?? undefined,
      changeFrequency: "daily" as const,
      priority: 0.5,
    })),
    { url: absoluteUrl("/policy"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
