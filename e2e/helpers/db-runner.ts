import * as readline from "node:readline";
import { createPrismaClient } from "@hokan/db";
import {
  createDisposal,
  createItem,
  createValuation,
  resetDatabaseForE2e,
  type SeedDisposal,
  type SeedItem,
  type SeedValuation,
} from "@hokan/db/testing";

type DbCommand =
  | { action: "resetDatabase" }
  | {
    action: "seedItem";
    payload: Partial<SeedItem>;
  }
  | {
    action: "seedDisposal";
    payload: SeedDisposal;
  }
  | {
    action: "seedValuation";
    payload: SeedValuation;
  };

function resolveDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for the E2E db runner");
  return url;
}

const prisma = createPrismaClient({ databaseUrl: resolveDatabaseUrl() });

async function run(command: DbCommand) {
  switch (command.action) {
    case "resetDatabase":
      return resetDatabaseForE2e(prisma).then(() => null);
    case "seedItem":
      return createItem(prisma, {
        ...command.payload,
        name: command.payload.name ?? "Item",
        category: command.payload.category ?? "other",
      });
    case "seedDisposal":
      return createDisposal(prisma, command.payload);
    case "seedValuation":
      return createValuation(prisma, command.payload);
  }
}

const rl = readline.createInterface({ input: process.stdin });
let processing = Promise.resolve();

rl.on("line", (line) => {
  processing = processing
    .catch(() => undefined)
    .then(async () => {
      try {
        const command = JSON.parse(line) as DbCommand;
        const result = await run(command);
        process.stdout.write(JSON.stringify(result) + "\n");
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        process.stdout.write(JSON.stringify({ error: message }) + "\n");
      }
    });
});

rl.on("close", () => {
  processing = processing.finally(async () => {
    await prisma.close();
  });
});
