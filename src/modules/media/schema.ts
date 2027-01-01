import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** `key` fayl mazmunidan hisoblanadi: bir xil rasm ikki marta saqlanmaydi. */
export const media = sqliteTable("media", {
  key: text("key").primaryKey(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
