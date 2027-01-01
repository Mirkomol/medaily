import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import type { Database } from "./client";

export function runMigrations(db: Database, migrationsFolder = "./drizzle") {
  migrate(db, { migrationsFolder });
}
