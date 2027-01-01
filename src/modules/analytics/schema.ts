import {
  index,
  integer,
  primaryKey,
  sqliteTable,
} from "drizzle-orm/sqlite-core";
import { postTranslations } from "@/modules/posts/schema";

/** Faqat kunlik son: kim öqigani haqida hech narsa saqlanmaydi. */
export const dailyViews = sqliteTable(
  "daily_views",
  {
    translationId: integer("translation_id")
      .notNull()
      .references(() => postTranslations.id, { onDelete: "cascade" }),
    /** `dayNumber` qaytargan raqam: Toshkent vaqti böyicha kun. */
    day: integer("day").notNull(),
    views: integer("views").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.translationId, t.day] }),
    index("daily_views_day_idx").on(t.day),
  ],
);
