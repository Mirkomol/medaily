import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { locales } from "@/shared/i18n/locales";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
};

/**
 * Rejalashtirilgan post alohida holat emas: u `published`, lekin
 * `publishedAt` kelajakda. Shunda vaqti kelganda holatni özgartiradigan
 * fon vazifasi kerak bölmaydi.
 */
export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("draft"),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    ...timestamps,
  },
  (t) => [
    index("posts_status_published_at_idx").on(t.status, t.publishedAt),
    check("posts_status_check", sql`${t.status} in ('draft', 'published')`),
    check(
      "posts_published_at_check",
      sql`${t.status} = 'draft' or ${t.publishedAt} is not null`,
    ),
  ],
);

export const postTranslations = sqliteTable(
  "post_translations",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: locales }).notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    /** Tiptap hujjati (JSON). */
    content: text("content", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("post_translations_post_locale_uq").on(t.postId, t.locale),
    uniqueIndex("post_translations_locale_slug_uq").on(t.locale, t.slug),
    check(
      "post_translations_locale_check",
      sql`${t.locale} in ('uz', 'en', 'ru')`,
    ),
  ],
);

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
});

export const tagTranslations = sqliteTable(
  "tag_translations",
  {
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: locales }).notNull(),
    name: text("name").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tagId, t.locale] }),
    check(
      "tag_translations_locale_check",
      sql`${t.locale} in ('uz', 'en', 'ru')`,
    ),
  ],
);

export const postTags = sqliteTable(
  "post_tags",
  {
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.tagId] }),
    index("post_tags_tag_idx").on(t.tagId),
  ],
);
