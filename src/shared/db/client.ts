import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import BetterSqlite3 from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { readEnv } from "@/shared/config/env";

export function openDatabase(path: string) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });

  const client = new BetterSqlite3(path);
  client.pragma("journal_mode = WAL");
  client.pragma("synchronous = NORMAL");
  client.pragma("foreign_keys = ON");
  client.pragma("busy_timeout = 5000");

  return drizzle({ client });
}

export type Database = ReturnType<typeof openDatabase>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
/** Alohida ham, tranzaksiya ichida ham ishlaydigan funksiyalar uchun. */
export type Connection = Database | Transaction;

// Dev rejimida modul qayta yuklanganda yangi ulanish ochilib ketmasligi uchun
// yagona ulanish globalThis'da saqlanadi.
const store = globalThis as typeof globalThis & { medailyDb?: Database };

export function getDatabase(): Database {
  store.medailyDb ??= openDatabase(readEnv().DATABASE_PATH);
  return store.medailyDb;
}
