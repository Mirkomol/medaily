import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import type { Database } from "./client";

/**
 * SQLite jadvalni özgartirish uchun uni qayta yaratadi. Tashqi kalitlar yoqiq
 * bölsa, eski jadval öchirilganda bog'langan qatorlar ham öchib ketadi.
 * Migratsiya tranzaksiya ichida ishlagani uchun PRAGMA'ni faqat tashqarida
 * öchirib bölinadi.
 */
export function runMigrations(db: Database, migrationsFolder = "./drizzle") {
  const client = db.$client;
  client.pragma("foreign_keys = OFF");
  try {
    migrate(db, { migrationsFolder });
  } finally {
    client.pragma("foreign_keys = ON");
  }

  const broken = client.pragma("foreign_key_check") as unknown[];
  if (broken.length > 0) {
    throw new Error(
      `Migratsiyadan keyin ${broken.length} ta bog'lanish buzilgan. Zaxiradan tiklang.`,
    );
  }
}
