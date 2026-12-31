import { createPrismaClient, type PrismaClient } from "@hokan/db";

declare global {
  var __hokanPrisma__: PrismaClient | undefined;
}

export const prisma =
  globalThis.__hokanPrisma__ ??
  createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__hokanPrisma__ = prisma;
}
