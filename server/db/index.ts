import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type Db = BetterSQLite3Database<typeof schema>;

const DB_PATH = process.env.NUXT_DB_PATH || resolve(process.cwd(), "data", "app.db");

let _db: Db | null = null;

export function getDb(): Db {
  if (_db) return _db;
  mkdirSync(dirname(DB_PATH), { recursive: true });
  const sqlite = new Database(DB_PATH);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  _db = drizzle(sqlite, { schema });
  migrate(_db, { migrationsFolder: resolve(process.cwd(), "server/db/migrations") });
  return _db;
}
