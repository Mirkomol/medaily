import type { JSONContent } from "@tiptap/core";
import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { media } from "@/modules/media/schema";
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

export const posts = sqliteTable("posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  coverKey: text("cover_key").references(() => media.key, {
    onDelete: "set null",
  }),
  ...timestamps,
});

/**
 * Postning bitta tildagi ishchi nusxasi: muharrir shu yerga saqlaydi.
 * Öquvchi buni emas, `publishedRevisionId` körsatgan nusxani köradi.
 *
 * Rejalashtirilgan post alohida holat emas: `publishedAt` kelajakda böladi.
 * Shunda vaqti kelganda holatni özgartiradigan fon vazifasi kerak bölmaydi.
 */
export const postTranslations = sqliteTable(
  "post_translations",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: locales }).notNull(),
    /** Birinchi nashrda sarlavhadan yasaladi yoki undan oldin qölda yoziladi. */
    slug: text("slug"),
    title: text("title").notNull().default(""),
    excerpt: text("excerpt").notNull().default(""),
    /** Tiptap hujjati. */
    content: text("content", { mode: "json" }).$type<JSONContent>().notNull(),
    /** Har saqlashda oshadi: ikki oynadagi tahrir bir-birini öchirmasligi uchun. */
    version: integer("version").notNull().default(1),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    publishedRevisionId: integer("published_revision_id").references(
      (): AnySQLiteColumn => postRevisions.id,
    ),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("post_translations_post_locale_uq").on(t.postId, t.locale),
    uniqueIndex("post_translations_locale_slug_uq").on(t.locale, t.slug),
    index("post_translations_locale_published_at_idx").on(
      t.locale,
      t.publishedAt,
    ),
    check(
      "post_translations_locale_check",
      sql`${t.locale} in ('uz', 'en', 'ru')`,
    ),
    check(
      "post_translations_published_check",
      sql`(${t.publishedAt} is null) = (${t.publishedRevisionId} is null) and (${t.publishedAt} is null or ${t.slug} is not null)`,
    ),
  ],
);

/** Har nashrda yaratiladigan özgarmas nusxa. */
export const postRevisions = sqliteTable(
  "post_revisions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    translationId: integer("translation_id")
      .notNull()
      .references((): AnySQLiteColumn => postTranslations.id, {
        onDelete: "cascade",
      }),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    content: text("content", { mode: "json" }).$type<JSONContent>().notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("post_revisions_translation_idx").on(t.translationId)],
);

/** Nashrdan keyin özgargan eski havolalar. */
export const slugRedirects = sqliteTable(
  "slug_redirects",
  {
    locale: text("locale", { enum: locales }).notNull(),
    slug: text("slug").notNull(),
    translationId: integer("translation_id")
      .notNull()
      .references(() => postTranslations.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.locale, t.slug] })],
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
