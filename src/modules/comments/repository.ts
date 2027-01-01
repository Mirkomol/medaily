import { and, asc, count, desc, eq, isNotNull, isNull } from "drizzle-orm";
import type { Database } from "@/shared/db/client";
import { comments } from "./schema";

/** Tasdiq kutayotgan izohlar shundan oshsa, yangisi qabul qilinmaydi. */
export const MAX_PENDING = 100;

export type Comment = typeof comments.$inferSelect;

type NewComment = {
  translationId: number;
  name: string;
  text: string;
  now: Date;
};

/** Izoh tasdiq kutib turadi. Navbat töla bölsa, `false`. */
export function addComment(
  db: Database,
  { translationId, name, text, now }: NewComment,
): boolean {
  if (countPending(db) >= MAX_PENDING) return false;
  db.insert(comments)
    .values({ translationId, name, text, createdAt: now })
    .run();
  return true;
}

export function countPending(db: Database): number {
  const row = db
    .select({ count: count() })
    .from(comments)
    .where(isNull(comments.approvedAt))
    .get();
  return row?.count ?? 0;
}

/** Öquvchi köradigan izohlar, suhbat tartibida. */
export function listApproved(db: Database, translationId: number): Comment[] {
  return db
    .select()
    .from(comments)
    .where(
      and(
        eq(comments.translationId, translationId),
        isNotNull(comments.approvedAt),
      ),
    )
    .orderBy(asc(comments.createdAt), asc(comments.id))
    .all();
}

export function listPending(db: Database): Comment[] {
  return db
    .select()
    .from(comments)
    .where(isNull(comments.approvedAt))
    .orderBy(asc(comments.createdAt), asc(comments.id))
    .all();
}

/**
 * Barcha postlardagi tasdiqlangan izohlar, yangisi birinchi. Sahifadagi sönggi
 * izoh öchirilsa, undan oldingi sahifa qaytadi: `page` shuni bildiradi.
 */
export function listApprovedPage(
  db: Database,
  { page, size }: { page: number; size: number },
) {
  const isApproved = isNotNull(comments.approvedAt);
  const total =
    db.select({ count: count() }).from(comments).where(isApproved).get()
      ?.count ?? 0;
  const shown = Math.min(page, Math.max(1, Math.ceil(total / size)));
  return {
    comments: db
      .select()
      .from(comments)
      .where(isApproved)
      .orderBy(desc(comments.createdAt), desc(comments.id))
      .limit(size)
      .offset((shown - 1) * size)
      .all(),
    page: shown,
    hasOlder: total > shown * size,
  };
}

export function approveComment(db: Database, id: number, now: Date) {
  db.update(comments)
    .set({ approvedAt: now })
    .where(and(eq(comments.id, id), isNull(comments.approvedAt)))
    .run();
}

export function deleteComment(db: Database, id: number) {
  db.delete(comments).where(eq(comments.id, id)).run();
}
