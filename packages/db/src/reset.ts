import type { PrismaClient } from "./client";

export async function resetDatabase(prisma: PrismaClient) {
  await prisma.execute(prisma.raw.sql`TRUNCATE TABLE valuations, disposals, items, auth_sessions, api_tokens RESTART IDENTITY CASCADE`.affectedCount().build());
}

export async function resetDatabaseForE2e(prisma: PrismaClient) {
  await prisma.execute(prisma.raw.sql`TRUNCATE TABLE valuations, disposals, items RESTART IDENTITY CASCADE`.affectedCount().build());
}

export async function resetAuth(prisma: PrismaClient) {
  await prisma.execute(prisma.raw.sql`TRUNCATE TABLE auth_sessions, api_tokens RESTART IDENTITY CASCADE`.affectedCount().build());
}
