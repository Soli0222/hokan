import { execFile } from "node:child_process";
import { promisify } from "node:util";
import pg from "pg";

const baseline = "20261231T0355_adopt_existing";
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");

const run = promisify(execFile);
const client = new pg.Client({ connectionString });

async function cli(command, ...args) {
  const { stdout } = await run(`node_modules/.bin/${command}`, args);
  process.stdout.write(stdout);
}

async function adoptLegacyDatabase() {
  const { rows: [tables] } = await client.query("SELECT to_regclass('prisma.signatures') AS signatures");
  if (tables.signatures) {
    const result = await client.query("SELECT 1 FROM prisma.signatures WHERE space = 'app'");
    if (result.rowCount) return;
  }

  // Use the original SQL history for both existing and empty databases, then
  // sign the exact cutover contract rather than assuming they match the latest.
  await cli("prisma7", "migrate", "deploy", "--config", "prisma7.config.ts");
  await cli("prisma", "db", "sign", baseline, "--no-advance-ref");
}

await client.connect();
try {
  // Serialize first adoption and deployment across simultaneously starting replicas.
  await client.query("SELECT pg_advisory_lock(hashtext('hokan-migration'))");
  await adoptLegacyDatabase();
  await cli("prisma", "db", "migrate", "--no-advance-ref");
  await cli("prisma", "db", "verify");
} finally {
  await client.end();
}
