import "server-only";

import { PrismaLibSql } from "@prisma/adapter-libsql";

import { LOCAL_DATABASE_URL } from "@/constants";

import { PrismaClient } from "../../../prisma/generated/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const url = process.env.DATABASE_URL || LOCAL_DATABASE_URL;
  if (process.env.VERCEL && url.startsWith("file:")) {
    throw new Error(
      "Set DATABASE_URL to a hosted libSQL database. This host has no lasting disk.",
    );
  }
  const adapter = new PrismaLibSql(
    { url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined },
    { timestampFormat: "unixepoch-ms" },
  );
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
