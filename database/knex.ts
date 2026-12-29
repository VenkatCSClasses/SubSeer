import knex from "knex";
import type { Knex } from "knex";
import pg from "pg";
import { env as cloudflareEnv } from "cloudflare:workers";
import { up as createInitialSchema } from "./migrations/20260410000000-initial-schema.ts";
import { up as addLoginNonce } from "./migrations/20260410010000-ignore-salt-use-key-for-login.ts";
import { up as addJwtSecret } from "./migrations/20260413000000-generate-jwt.ts";

type WorkerDatabaseEnv = {
  DATABASE_URL?: string;
  HYPERDRIVE?: { connectionString: string };
};

const workerEnv = cloudflareEnv as unknown as WorkerDatabaseEnv;

let knexInstance: Knex | undefined;

function getKnex(): Knex {
  if (!knexInstance) {
    knexInstance = knex({
      client: "pg",
      connection: workerEnv.HYPERDRIVE?.connectionString ??
        workerEnv.DATABASE_URL ??
        "postgresql://subseer:subseer@localhost:5432/subseer",
      pool: {
        min: 0,
        max: 5,
      },
    });
    (knexInstance.client as unknown as { driver: typeof pg }).driver = pg;
  }

  return knexInstance;
}

export const db = new Proxy(function () {}, {
  apply(_target, _thisArg, args) {
    const instance = getKnex();
    return Reflect.apply(instance, instance, args);
  },
  get(_target, property) {
    const instance = getKnex();
    const value = Reflect.get(instance, property, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
}) as unknown as Knex;

export async function runMigrations() {
  await db.schema.createTableIfNotExists("knex_migrations", (table) => {
    table.increments("id").primary();
    table.string("name", 255).notNullable();
    table.integer("batch").notNullable();
    table.timestamp("migration_time", { useTz: true }).notNullable()
      .defaultTo(db.fn.now());
  });

  const appliedRows = await db("knex_migrations").select("name");
  const applied = new Set(appliedRows.map((row) => row.name));
  const latestBatch = await db("knex_migrations").max("batch as batch")
    .first();
  const batch = Number(latestBatch?.batch ?? 0) + 1;

  const migrations = [
    { name: "20260410000000-initial-schema.ts", up: createInitialSchema },
    { name: "20260410010000-ignore-salt-use-key-for-login.ts", up: addLoginNonce },
    { name: "20260413000000-generate-jwt.ts", up: addJwtSecret },
  ];

  for (const migration of migrations) {
    if (applied.has(migration.name)) continue;
    await migration.up(db);
    await db("knex_migrations").insert({ name: migration.name, batch });
  }
}
