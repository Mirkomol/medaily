/**
 * Öquvchi köradigan postlar: nashr etilgan va vaqti kelganlari.
 * `proxy` ham ishlatadi, shuning uchun bu yerga muharrir kodi ulanmaydi.
 */
import type { JSONContent } from "@tiptap/core";
import { and, desc, eq, gt, inArray, isNotNull, lte } from "drizzle-orm";
import type { Database } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";
import { readingMinutes, summarize } from "./content/text";
import {
  postRevisions,
  posts,
  postTags,
  postTranslations,
  slugRedirects,
  tags,
  tagTranslations,
} from "./schema";

export type Tag = { slug: string; name: string };

export type PostSummary = {
  id: number;
  /** Postning shu tildagi nusxasi. */
  translationId: number;
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: Date;
  minutes: number;
  coverKey: string | null;
  tag: Tag | null;
};

export type PublishedPost = PostSummary & {
  content: JSONContent;
  revisionId: number;
  modifiedAt: Date;
  /** Shu postning barcha ochiq tillari, joriysi ham. */
  languages: PostAddress[];
};

export type PostAddress = { locale: Locale; slug: string };

type Scope = { locale: Locale; now: Date; tag?: string; ids?: number[] };

const isPublished = (now: Date) =>
  and(
    isNotNull(postTranslations.slug),
    isNotNull(postTranslations.publishedRevisionId),
    lte(postTranslations.publishedAt, now),
  );

const inScope = ({ locale, now, tag, ids }: Scope) =>
  and(
    eq(postTranslations.locale, locale),
    isPublished(now),
    tag ? eq(tags.slug, tag) : undefined,
    ids ? inArray(postTranslations.id, ids) : undefined,
  );

const selectPublished = (db: Database) =>
  db
    .select({
      id: postTranslations.postId,
      translationId: postTranslations.id,
      slug: postTranslations.slug,
      title: postRevisions.title,
      excerpt: postRevisions.excerpt,
      content: postRevisions.content,
      publishedAt: postTranslations.publishedAt,
      coverKey: posts.coverKey,
      tagSlug: tags.slug,
      tagName: tagTranslations.name,
      revisionId: postRevisions.id,
      modifiedAt: postRevisions.createdAt,
    })
    .from(postTranslations)
    .innerJoin(posts, eq(posts.id, postTranslations.postId))
    .innerJoin(
      postRevisions,
      eq(postRevisions.id, postTranslations.publishedRevisionId),
    )
    .leftJoin(postTags, eq(postTags.postId, postTranslations.postId))
    .leftJoin(tags, eq(tags.id, postTags.tagId))
    .leftJoin(
      tagTranslations,
      and(
        eq(tagTranslations.tagId, tags.id),
        eq(tagTranslations.locale, postTranslations.locale),
      ),
    )
    .$dynamic();

type Row = ReturnType<ReturnType<typeof selectPublished>["all"]>[number];

/** Bazadagi CHECK slug va sana borligini kafolatlaydi, `null` faqat tur uchun. */
function toPost({ tagSlug, tagName, excerpt, ...row }: Row) {
  const { slug, publishedAt } = row;
  if (!slug || !publishedAt) return null;
  return {
    ...row,
    slug,
    publishedAt,
    excerpt: excerpt.trim() || summarize(row.content),
    minutes: readingMinutes(row.content),
    tag: tagSlug ? { slug: tagSlug, name: tagName ?? tagSlug } : null,
  };
}

/** Shu tildagi postlar, yangisi birinchi. */
export function listPublished(
  db: Database,
  { limit, offset = 0, ...scope }: Scope & { limit: number; offset?: number },
): PostSummary[] {
  return selectPublished(db)
    .where(inScope(scope))
    .orderBy(desc(postTranslations.publishedAt), desc(postTranslations.id))
    .limit(limit)
    .offset(offset)
    .all()
    .flatMap((row) => {
      const post = toPost(row);
      if (!post) return [];
      const { content, revisionId, modifiedAt, ...summary } = post;
      return [summary];
    });
}

/** Shu nusxalardan saytda ochiq turganlari, tartibi saqlanadi. */
export function filterOpen(db: Database, ids: number[], now: Date): number[] {
  const open = new Set(
    db
      .select({ id: postTranslations.id })
      .from(postTranslations)
      .where(and(inArray(postTranslations.id, ids), isPublished(now)))
      .all()
      .map(({ id }) => id),
  );
  return ids.filter((id) => open.has(id));
}

export const isOpen = (db: Database, translationId: number, now: Date) =>
  filterOpen(db, [translationId], now).length > 0;

/** `since` dan keyin chiqqan postlarning sanalari. */
export function listPublishedDates(
  db: Database,
  { since, ...scope }: Scope & { since: Date },
): Date[] {
  return db
    .select({ publishedAt: postTranslations.publishedAt })
    .from(postTranslations)
    .leftJoin(postTags, eq(postTags.postId, postTranslations.postId))
    .leftJoin(tags, eq(tags.id, postTags.tagId))
    .where(and(inScope(scope), gt(postTranslations.publishedAt, since)))
    .all()
    .flatMap(({ publishedAt }) => publishedAt ?? []);
}

export function findPublished(
  db: Database,
  { slug, ...scope }: Scope & { slug: string },
): PublishedPost | null {
  const row = selectPublished(db)
    .where(and(inScope(scope), eq(postTranslations.slug, slug)))
    .get();
  const post = row && toPost(row);
  if (!post) return null;

  const languages = db
    .select({ locale: postTranslations.locale, slug: postTranslations.slug })
    .from(postTranslations)
    .where(and(eq(postTranslations.postId, post.id), isPublished(scope.now)))
    .orderBy(postTranslations.id)
    .all()
    .flatMap(({ locale, slug }) => (slug ? [{ locale, slug }] : []));
  return { ...post, languages };
}

/**
 * Sahifadan oldin, status kodini tanlash uchun: post shu manzilda bormi,
 * boshqasiga köchganmi yoki umuman yöqmi (`null`).
 */
export function resolveSlug(
  db: Database,
  { slug, locale, now }: PostAddress & { now: Date },
): { slug: string; moved: boolean } | null {
  const select = () =>
    db
      .select({ slug: postTranslations.slug })
      .from(postTranslations)
      .$dynamic();
  const open = and(eq(postTranslations.locale, locale), isPublished(now));

  const current = select()
    .where(and(open, eq(postTranslations.slug, slug)))
    .get();
  if (current) return { slug, moved: false };

  const moved = select()
    .innerJoin(
      slugRedirects,
      eq(slugRedirects.translationId, postTranslations.id),
    )
    .where(
      and(open, eq(slugRedirects.locale, locale), eq(slugRedirects.slug, slug)),
    )
    .get();
  return moved?.slug ? { slug: moved.slug, moved: true } : null;
}

export function findTag(
  db: Database,
  { slug, locale }: PostAddress,
): Tag | null {
  const tag = db
    .select({ slug: tags.slug, name: tagTranslations.name })
    .from(tags)
    .innerJoin(tagTranslations, eq(tagTranslations.tagId, tags.id))
    .where(and(eq(tags.slug, slug), eq(tagTranslations.locale, locale)))
    .get();
  return tag ?? null;
}

/** Shu tilda kamida bitta posti bor mavzular. */
export function listUsedTags(db: Database, scope: Scope): Tag[] {
  return db
    .selectDistinct({
      id: tags.id,
      slug: tags.slug,
      name: tagTranslations.name,
    })
    .from(postTranslations)
    .innerJoin(postTags, eq(postTags.postId, postTranslations.postId))
    .innerJoin(tags, eq(tags.id, postTags.tagId))
    .innerJoin(
      tagTranslations,
      and(
        eq(tagTranslations.tagId, tags.id),
        eq(tagTranslations.locale, postTranslations.locale),
      ),
    )
    .where(inScope(scope))
    .orderBy(tags.id)
    .all()
    .map(({ slug, name }) => ({ slug, name }));
}

/** Sitemap uchun: barcha tillardagi barcha ochiq postlar. */
export function listAddresses(db: Database, now: Date) {
  return db
    .select({
      postId: postTranslations.postId,
      locale: postTranslations.locale,
      slug: postTranslations.slug,
      modifiedAt: postRevisions.createdAt,
    })
    .from(postTranslations)
    .innerJoin(
      postRevisions,
      eq(postRevisions.id, postTranslations.publishedRevisionId),
    )
    .where(isPublished(now))
    .orderBy(desc(postTranslations.publishedAt), desc(postTranslations.id))
    .all()
    .flatMap(({ slug, ...row }) => (slug ? [{ ...row, slug }] : []));
}
