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

/** Barcha postlardagi tasdiqlangan izohlar, yangisi birinchi. */
export function listRecentApproved(
  db: Database,
  { limit, offset }: { limit: number; offset: number },
): Comment[] {
  return db
    .select()
    .from(comments)
    .where(isNotNull(comments.approvedAt))
    .orderBy(desc(comments.createdAt), desc(comments.id))
    .limit(limit)
    .offset(offset)
    .all();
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
