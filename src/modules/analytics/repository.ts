import { gte, sql, sum } from "drizzle-orm";
import type { Database } from "@/shared/db/client";
import { dailyViews } from "./schema";

export function addView(db: Database, translationId: number, day: number) {
  db.insert(dailyViews)
    .values({ translationId, day, views: 1 })
    .onConflictDoUpdate({
      target: [dailyViews.translationId, dailyViews.day],
      set: { views: sql`${dailyViews.views} + 1` },
    })
    .run();
}

/** `since` kunidan boshlab kunlik jami. Öqilmagan kunlar qaytmaydi. */
export function listDays(db: Database, since: number) {
  return db
    .select({
      day: dailyViews.day,
      views: sum(dailyViews.views).mapWith(Number),
    })
    .from(dailyViews)
    .where(gte(dailyViews.day, since))
    .groupBy(dailyViews.day)
    .all();
}

/** Har post: `since` kunidan boshlab va butun davrda necha marta öqilgan. */
export function listPosts(db: Database, since: number) {
  const recent =
    sql<number>`sum(iif(${dailyViews.day} >= ${since}, ${dailyViews.views}, 0))`.mapWith(
      Number,
    );
  const total = sum(dailyViews.views).mapWith(Number);
  return db
    .select({ translationId: dailyViews.translationId, recent, total })
    .from(dailyViews)
    .groupBy(dailyViews.translationId)
    .orderBy(sql`2 desc, 3 desc`)
    .all();
}
