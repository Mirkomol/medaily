import type { JSONContent } from "@tiptap/core";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import {
  addToIndex,
  clearIndex,
  removeFromIndex,
} from "@/modules/search/repository";
import type { Connection, Database } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";
import { isEmptyDocument } from "./content/document";
import { plainText } from "./content/text";
import {
  postRevisions,
  posts,
  postTags,
  postTranslations,
  slugRedirects,
  tags,
  tagTranslations,
} from "./schema";
import { slugify } from "./slug";

const isChanged = sql<number>`coalesce(
  ${postTranslations.title} <> ${postRevisions.title}
  or ${postTranslations.excerpt} <> ${postRevisions.excerpt}
  or ${postTranslations.content} <> ${postRevisions.content}, 0)`.mapWith(
  Boolean,
);

export type AdminPost = {
  id: number;
  updatedAt: Date;
  translations: {
    locale: Locale;
    title: string;
    publishedAt: Date | null;
    changed: boolean;
  }[];
};

export function listForAdmin(db: Database): AdminPost[] {
  const rows = db
    .select({
      id: posts.id,
      postUpdatedAt: posts.updatedAt,
      locale: postTranslations.locale,
      title: postTranslations.title,
      publishedAt: postTranslations.publishedAt,
      updatedAt: postTranslations.updatedAt,
      changed: isChanged,
    })
    .from(posts)
    .leftJoin(postTranslations, eq(postTranslations.postId, posts.id))
    .leftJoin(
      postRevisions,
      eq(postRevisions.id, postTranslations.publishedRevisionId),
    )
    .orderBy(postTranslations.id)
    .all();

  const byId = new Map<number, AdminPost>();
  for (const row of rows) {
    const post = byId.get(row.id) ?? {
      id: row.id,
      updatedAt: row.postUpdatedAt,
      translations: [],
    };
    byId.set(row.id, post);
    if (!row.locale || !row.updatedAt) continue;
    if (row.updatedAt > post.updatedAt) post.updatedAt = row.updatedAt;
    post.translations.push({
      locale: row.locale,
      title: row.title ?? "",
      publishedAt: row.publishedAt,
      changed: row.changed,
    });
  }
  return [...byId.values()].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || b.id - a.id,
  );
}

export type EditorTranslation = {
  locale: Locale;
  slug: string | null;
  title: string;
  excerpt: string;
  content: JSONContent;
  version: number;
  publishedAt: Date | null;
  changed: boolean;
};

export type EditorPost = {
  id: number;
  coverKey: string | null;
  tagId: number | null;
  translations: EditorTranslation[];
};

const selectTranslations = (db: Connection) =>
  db
    .select({
      locale: postTranslations.locale,
      slug: postTranslations.slug,
      title: postTranslations.title,
      excerpt: postTranslations.excerpt,
      content: postTranslations.content,
      version: postTranslations.version,
      publishedAt: postTranslations.publishedAt,
      changed: isChanged,
    })
    .from(postTranslations)
    .leftJoin(
      postRevisions,
      eq(postRevisions.id, postTranslations.publishedRevisionId),
    );

export function getForEditor(db: Database, id: number): EditorPost | null {
  const post = db.select().from(posts).where(eq(posts.id, id)).get();
  if (!post) return null;
  const tag = db.select().from(postTags).where(eq(postTags.postId, id)).get();
  return {
    id,
    coverKey: post.coverKey,
    tagId: tag?.tagId ?? null,
    translations: selectTranslations(db)
      .where(eq(postTranslations.postId, id))
      .all(),
  };
}

export function createPost(db: Database): number {
  return db.insert(posts).values({}).returning({ id: posts.id }).get().id;
}

/** Tarjimalar, nusxalar va eski havolalar ham birga öchadi. */
export function deletePost(db: Database, id: number) {
  db.transaction((tx) => {
    const translations = tx
      .select({ id: postTranslations.id })
      .from(postTranslations)
      .where(eq(postTranslations.postId, id))
      .all();
    for (const translation of translations) removeFromIndex(tx, translation.id);
    tx.delete(posts).where(eq(posts.id, id)).run();
  });
}

type Key = { postId: number; locale: Locale };

const whereKey = ({ postId, locale }: Key) =>
  and(eq(postTranslations.postId, postId), eq(postTranslations.locale, locale));

export type Draft = { title: string; excerpt: string; content: JSONContent };

export type SaveResult =
  { ok: true; version: number } | { ok: false; error: "conflict" | "notFound" };

const isSameDraft = (a: Draft, b: Draft) =>
  a.title === b.title &&
  a.excerpt === b.excerpt &&
  JSON.stringify(a.content) === JSON.stringify(b.content);

/**
 * Qoralamani saqlaydi. `version` brauzer oxirgi körgan raqam (yangi til uchun
 * 0). Bazadagisi boshqa bölsa, demak boshqa oynada yozilgan: ustidan yozilmaydi.
 */
export function saveDraft(
  db: Database,
  key: Key,
  version: number,
  draft: Draft,
): SaveResult {
  return db.transaction((tx): SaveResult => {
    const current = tx
      .select()
      .from(postTranslations)
      .where(whereKey(key))
      .get();

    if ((current?.version ?? 0) !== version) {
      // Javob yölda yöqolib, brauzer shu matnni qayta yuborgan bölishi mumkin.
      return current?.version === version + 1 && isSameDraft(current, draft)
        ? { ok: true, version: current.version }
        : { ok: false, error: "conflict" };
    }
    if (current) {
      tx.update(postTranslations)
        .set({ ...draft, version: version + 1 })
        .where(whereKey(key))
        .run();
      return { ok: true, version: version + 1 };
    }
    if (!tx.select().from(posts).where(eq(posts.id, key.postId)).get()) {
      return { ok: false, error: "notFound" };
    }
    tx.insert(postTranslations)
      .values({ ...key, ...draft })
      .run();
    return { ok: true, version: 1 };
  });
}

/** Havola boshqa postda ishlatilayotgan yoki eski havolasi bölsa, band. */
function isSlugTaken(db: Connection, locale: Locale, slug: string, id: number) {
  const used = db
    .select({ id: postTranslations.id })
    .from(postTranslations)
    .where(
      and(
        eq(postTranslations.locale, locale),
        eq(postTranslations.slug, slug),
        ne(postTranslations.id, id),
      ),
    )
    .get();
  const redirected = db
    .select({ id: slugRedirects.translationId })
    .from(slugRedirects)
    .where(
      and(
        eq(slugRedirects.locale, locale),
        eq(slugRedirects.slug, slug),
        ne(slugRedirects.translationId, id),
      ),
    )
    .get();
  return Boolean(used ?? redirected);
}

export type SlugResult =
  | { ok: true; slug: string }
  | { ok: false; error: "slugTaken" | "slugEmpty" | "notFound" };

/** Nashr etilgan postning eski havolasi saqlanadi va yangisiga yönaltiriladi. */
export function changeSlug(db: Database, key: Key, text: string): SlugResult {
  const slug = slugify(text);
  if (!slug) return { ok: false, error: "slugEmpty" };

  return db.transaction((tx): SlugResult => {
    const current = tx
      .select()
      .from(postTranslations)
      .where(whereKey(key))
      .get();
    if (!current) return { ok: false, error: "notFound" };
    if (current.slug === slug) return { ok: true, slug };
    if (isSlugTaken(tx, key.locale, slug, current.id)) {
      return { ok: false, error: "slugTaken" };
    }

    // Eski havolaga qaytilsa, u yana asosiy havola böladi.
    tx.delete(slugRedirects)
      .where(
        and(eq(slugRedirects.locale, key.locale), eq(slugRedirects.slug, slug)),
      )
      .run();
    if (current.slug && current.publishedAt) {
      tx.insert(slugRedirects)
        .values({
          locale: key.locale,
          slug: current.slug,
          translationId: current.id,
        })
        .run();
    }
    tx.update(postTranslations).set({ slug }).where(whereKey(key)).run();
    return { ok: true, slug };
  });
}

function freeSlug(
  tx: Connection,
  locale: Locale,
  title: string,
  ids: { postId: number; id: number },
) {
  const base = slugify(title) || `post-${ids.postId}`;
  let slug = base;
  for (let n = 2; isSlugTaken(tx, locale, slug, ids.id); n++) {
    slug = `${base}-${n}`;
  }
  return slug;
}

export type PublishResult =
  | { ok: true; slug: string; publishedAt: Date }
  | { ok: false; error: "conflict" | "notFound" | "titleEmpty" | "bodyEmpty" };

/**
 * Qoralamaning joriy matnini nashr etadi. `publishedAt` berilmasa, avvalgi
 * sana saqlanadi, birinchi nashrda esa `now` olinadi.
 */
export function publish(
  db: Database,
  key: Key,
  {
    version,
    publishedAt,
    now,
  }: { version: number; publishedAt: Date | null; now: Date },
): PublishResult {
  return db.transaction((tx): PublishResult => {
    const draft = tx.select().from(postTranslations).where(whereKey(key)).get();
    if (!draft) return { ok: false, error: "notFound" };
    if (draft.version !== version) return { ok: false, error: "conflict" };
    if (!draft.title.trim()) return { ok: false, error: "titleEmpty" };
    if (isEmptyDocument(draft.content)) {
      return { ok: false, error: "bodyEmpty" };
    }

    const revision = tx
      .insert(postRevisions)
      .values({
        translationId: draft.id,
        title: draft.title,
        excerpt: draft.excerpt,
        content: draft.content,
      })
      .returning({ id: postRevisions.id })
      .get();
    const published = {
      slug: draft.slug ?? freeSlug(tx, key.locale, draft.title, draft),
      publishedAt: publishedAt ?? draft.publishedAt ?? now,
    };
    tx.update(postTranslations)
      .set({ ...published, publishedRevisionId: revision.id })
      .where(whereKey(key))
      .run();
    addToIndex(tx, searchEntry({ ...draft, locale: key.locale }));
    return { ok: true, ...published };
  });
}

/** Post saytdan olinadi; matni va havolasi qoralamada qoladi. */
export function unpublish(db: Database, key: Key) {
  db.transaction((tx) => {
    const closed = tx
      .update(postTranslations)
      .set({ publishedAt: null, publishedRevisionId: null })
      .where(whereKey(key))
      .returning({ id: postTranslations.id })
      .get();
    if (closed) removeFromIndex(tx, closed.id);
  });
}

const searchEntry = ({
  id,
  locale,
  title,
  excerpt,
  content,
}: Draft & { id: number; locale: Locale }) => ({
  id,
  locale,
  title,
  body: `${excerpt} ${plainText(content)}`,
});

/**
 * Qidiruv jadvalini nashr etilgan nusxalardan qaytadan tuzadi. Migratsiyadan
 * keyin chaqiriladi: eski postlar ham, soddalashtirish qoidasi özgargan
 * postlar ham tög'ri topiladi.
 */
export function rebuildSearchIndex(db: Database) {
  db.transaction((tx) => {
    clearIndex(tx);
    const published = tx
      .select({
        id: postTranslations.id,
        locale: postTranslations.locale,
        title: postRevisions.title,
        excerpt: postRevisions.excerpt,
        content: postRevisions.content,
      })
      .from(postTranslations)
      .innerJoin(
        postRevisions,
        eq(postRevisions.id, postTranslations.publishedRevisionId),
      )
      .all();
    for (const post of published) addToIndex(tx, searchEntry(post));
  });
}

export type PostTitle = {
  id: number;
  locale: Locale;
  slug: string | null;
  title: string;
  isOpen: boolean;
};

/** Izoh va statistika yonida postni körsatish uchun. */
export function listTitles(
  db: Database,
  ids: number[],
  now: Date,
): PostTitle[] {
  return db
    .select({
      id: postTranslations.id,
      locale: postTranslations.locale,
      slug: postTranslations.slug,
      title: postTranslations.title,
      publishedTitle: postRevisions.title,
      publishedAt: postTranslations.publishedAt,
    })
    .from(postTranslations)
    .leftJoin(
      postRevisions,
      eq(postRevisions.id, postTranslations.publishedRevisionId),
    )
    .where(inArray(postTranslations.id, ids))
    .all()
    .map(({ publishedTitle, publishedAt, title, ...post }) => ({
      ...post,
      title: publishedTitle ?? title,
      isOpen: publishedAt !== null && publishedAt <= now,
    }));
}

export function setCover(db: Database, id: number, coverKey: string | null) {
  db.update(posts).set({ coverKey }).where(eq(posts.id, id)).run();
}

export function setTag(db: Database, postId: number, tagId: number | null) {
  db.transaction((tx) => {
    tx.delete(postTags).where(eq(postTags.postId, postId)).run();
    if (tagId) tx.insert(postTags).values({ postId, tagId }).run();
  });
}

export function listTags(db: Database, locale: Locale) {
  return db
    .select({ id: tags.id, name: tagTranslations.name })
    .from(tags)
    .innerJoin(tagTranslations, eq(tagTranslations.tagId, tags.id))
    .where(eq(tagTranslations.locale, locale))
    .orderBy(tags.id)
    .all();
}
