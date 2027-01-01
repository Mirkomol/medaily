import { and, desc, eq, lte } from "drizzle-orm";
import type { Database } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";
import { posts, postTranslations } from "./schema";

export type PostSummary = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: Date;
};

type ListOptions = { locale: Locale; now: Date; limit: number };

/** Shu tilda yozilgan va vaqti kelgan postlar, yangisi birinchi. */
export function listPublished(
  db: Database,
  { locale, now, limit }: ListOptions,
): PostSummary[] {
  const rows = db
    .select({
      id: posts.id,
      slug: postTranslations.slug,
      title: postTranslations.title,
      excerpt: postTranslations.excerpt,
      publishedAt: posts.publishedAt,
    })
    .from(posts)
    .innerJoin(postTranslations, eq(postTranslations.postId, posts.id))
    .where(
      and(
        eq(postTranslations.locale, locale),
        eq(posts.status, "published"),
        lte(posts.publishedAt, now),
      ),
    )
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(limit)
    .all();

  return rows.flatMap((row) =>
    row.publishedAt ? [{ ...row, publishedAt: row.publishedAt }] : [],
  );
}
