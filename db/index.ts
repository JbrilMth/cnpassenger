import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

export type Database = NeonDatabase<typeof schema>;

declare global {
  var __cnpassengersPool: Pool | undefined;
  var __cnpassengersDb: Database | undefined;
}

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "Database connection string is missing. Set DATABASE_URL_POOLED (or DATABASE_URL for tooling)."
    );
  }
  return url;
}

export function getPool(): Pool {
  if (!globalThis.__cnpassengersPool) {
    globalThis.__cnpassengersPool = new Pool({
      connectionString: getDatabaseUrl(),
    });
  }
  return globalThis.__cnpassengersPool;
}

export function getDb(): Database {
  if (!globalThis.__cnpassengersDb) {
    globalThis.__cnpassengersDb = drizzle({
      client: getPool(),
      schema,
    });
  }
  return globalThis.__cnpassengersDb;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
