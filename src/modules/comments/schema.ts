import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { postTranslations } from "@/modules/posts/schema";

/** Izoh postning bitta tildagi nusxasiga yoziladi va shu tilda körinadi. */
export const comments = sqliteTable(
  "comments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    translationId: integer("translation_id")
      .notNull()
      .references(() => postTranslations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    text: text("text").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    /** Bösh bölsa, izoh tasdiq kutyapti va saytda körinmaydi. */
    approvedAt: integer("approved_at", { mode: "timestamp_ms" }),
  },
  (t) => [index("comments_translation_idx").on(t.translationId, t.approvedAt)],
);
