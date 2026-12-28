import knex from "knex";
import type { Knex } from "knex";
import { env as cloudflareEnv } from "cloudflare:workers";
import Database from "libsql";

// @ts-ignore - internal knex dialect
const Client_BetterSQLite3 =
  (await import("knex/lib/dialects/better-sqlite3/index.js")).default;

class Client_LibSQL extends Client_BetterSQLite3 {
  _driver() {
    return Database;
  }
}

function getDenoEnv(name: string): string | undefined {
  try {
    const deno = (globalThis as typeof globalThis & {
      Deno?: { env?: { get(name: string): string | undefined } };
    }).Deno;
    return deno?.env?.get(name);
  } catch {
    return undefined;
  }
}

type WorkerDatabaseEnv = {
  DATABASE_URL?: string;
  HYPERDRIVE?: { connectionString: string };
};

const workerEnv = cloudflareEnv as unknown as WorkerDatabaseEnv;

const isTest = (() => {
  return parseInt(getDenoEnv("IS_TEST") ?? "0");
})();

const config: Knex.Config = (() => {
  if (isTest == 1) {
    return {
      client: Client_LibSQL as any,
      connection: {
        filename: ":memory:",
      },
      useNullAsDefault: true,
    };
  } else {
    return {
      client: "pg",
      connection: workerEnv.HYPERDRIVE?.connectionString ??
        workerEnv.DATABASE_URL ??
        getDenoEnv("DATABASE_URL") ??
        "postgresql://subseer:subseer@localhost:5432/subseer",
      pool: {
        min: 0,
        max: 5,
      },
    };
  }
})();

const migrationConfig: Knex.MigratorConfig = {
  directory: "./database/migrations",
  extension: "ts",
  tableName: "knex_migrations",
};

export const db = knex(config);

export async function runMigrations() {
  await db.migrate.latest(migrationConfig);
}
