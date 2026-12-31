import { execFile as execFileCallback } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { createPrismaClient } from "@hokan/db";
import pg from "pg";
import { expect, it } from "vitest";

const execFile = promisify(execFileCallback);
const dbWorkspace = fileURLToPath(new URL("../../../db/", import.meta.url));

it("adopts a populated legacy database and safely runs on later starts", async () => {
  const testUrl = new URL(process.env.DATABASE_URL ?? "");
  if (testUrl.pathname !== "/hokan_test" || process.env.HOKAN_TEST_SLOT === undefined) {
    throw new Error("Run this test from the isolated integration runner");
  }

  const databaseName = `prisma_adoption_${randomUUID().replaceAll("-", "")}`;
  const admin = new pg.Client({ connectionString: testUrl.href });
  await admin.connect();

  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    const legacyUrl = new URL(testUrl);
    legacyUrl.pathname = `/${databaseName}`;
    const options = { cwd: dbWorkspace, env: { ...process.env, DATABASE_URL: legacyUrl.href } };
    const legacy = new pg.Client({ connectionString: legacyUrl.href });
    const itemId = randomUUID();

    try {
      await execFile("node_modules/.bin/prisma7", ["migrate", "deploy", "--config", "prisma7.config.ts"], options);
      await legacy.connect();
      await legacy.query(
        "INSERT INTO items (id, name, category, acquired_on, updated_at) VALUES ($1, $2, $3, $4, $5)",
        [itemId, "Existing item", "other", "2024-02-29", "2024-02-29T13:14:15.000Z"],
      );
      expect((await legacy.query("SELECT to_regclass('prisma.signatures') AS signatures")).rows[0].signatures)
        .toBeNull();

      await execFile(process.execPath, ["scripts/migrate.mjs"], options);
      await execFile(process.execPath, ["scripts/migrate.mjs"], options);

      const signatures = await legacy.query("SELECT 1 FROM prisma.signatures WHERE space = 'app'");
      expect(signatures.rowCount).toBe(1);
      expect((await legacy.query("SELECT 1 FROM _prisma_migrations")).rowCount).toBe(1);

      const prisma = createPrismaClient({ databaseUrl: legacyUrl.href });
      try {
        const item = await prisma.orm.public.Item.whereUnique({ id: itemId }).first();
        expect(item).toMatchObject({
          name: "Existing item",
          acquiredOn: "2024-02-29",
          updatedAt: new Date("2024-02-29T13:14:15.000Z"),
        });
      } finally {
        await prisma.close();
      }
    } finally {
      await legacy.end();
      await admin.query(`DROP DATABASE "${databaseName}" WITH (FORCE)`);
    }
  } finally {
    await admin.end();
  }
}, 30_000);
