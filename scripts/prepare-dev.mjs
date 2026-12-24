// Runs before `npm run dev`, and with --code-only before `npm run dev:check`.
// Each step first checks whether it is needed, so a normal start takes well
// under a second instead of launching PowerShell, Docker and Prisma every time.
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { connect } from "node:net";

const require = createRequire(import.meta.url);
const codeOnly = process.argv.includes("--code-only");

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const prisma = (...args) => run(process.execPath, [require.resolve("prisma/build/index.js"), ...args]);

function generatePrismaClient() {
  const client = "lib/generated/prisma/client.ts";
  const stampFile = "lib/generated/prisma/.dev-stamp";
  const stamp = () => {
    const inputs = ["prisma/schema.prisma", "prisma.config.ts", require.resolve("prisma/package.json")];
    const hash = createHash("sha256");
    for (const input of inputs) hash.update(readFileSync(input));
    // The client's own timestamp invalidates the stamp after a manual generate.
    return `${hash.digest("hex")} ${statSync(client).mtimeMs}`;
  };
  if (existsSync(client) && existsSync(stampFile) && readFileSync(stampFile, "utf8") === stamp()) return;
  prisma("generate");
  writeFileSync(stampFile, stamp());
}

function isListening(host, port) {
  return new Promise((resolve) => {
    const socket = connect({ host, port, timeout: 2000 });
    const finish = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

async function startDatabase(url) {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const port = Number(url.port || 5432);
  if (await isListening(host, port)) return;
  if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
    throw new Error(`The database at ${host}:${port} is not reachable.`);
  }
  if (process.platform === "win32") {
    run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "scripts/start-local-postgres.ps1", "-Port", String(port)]);
  } else {
    run("docker", ["compose", "-f", "infra/docker-compose.yml", "up", "-d", "postgres"]);
  }
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (await isListening(host, port)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Postgres did not start listening on ${host}:${port}.`);
}

// Asks the database itself, so a reset or replaced database is always noticed.
async function hasPendingMigrations(url) {
  const expected = readdirSync("prisma/migrations", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  const { Client } = createRequire(require.resolve("@prisma/adapter-pg"))("pg");
  const client = new Client({ connectionString: url.href, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const schema = client.escapeIdentifier(url.searchParams.get("schema") ?? "public");
    const { rows } = await client.query(
      `SELECT migration_name, finished_at FROM ${schema}._prisma_migrations WHERE rolled_back_at IS NULL`
    );
    if (rows.some((row) => !row.finished_at)) return true;
    const applied = new Set(rows.map((row) => row.migration_name));
    return expected.some((name) => !applied.has(name));
  } catch {
    return true; // Let Prisma decide, and report any real problem.
  } finally {
    await client.end().catch(() => {});
  }
}

try {
  if (!codeOnly) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Copy .env.example to .env first.");
    const url = new URL(process.env.DATABASE_URL);
    await startDatabase(url);
    await import("./prepare-next-dev.mjs");
    if (await hasPendingMigrations(url)) prisma("migrate", "deploy");
  }
  generatePrismaClient();
  await import("./generate-json-types.mjs");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
