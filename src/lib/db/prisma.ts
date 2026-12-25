import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { DEFAULT_POOL_SIZE } from "@/constants";

import { PrismaClient } from "../../../prisma/generated/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DATABASE_POOL_SIZE) || DEFAULT_POOL_SIZE,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
