import "server-only";
import { io } from "next/cache";
import { isOpen } from "@/modules/posts/published-repository";
import { clientIp } from "@/shared/client-ip";
import { dayNumber } from "@/shared/day";
import { getDatabase } from "@/shared/db/client";
import { isBot } from "./bot";
import * as repository from "./repository";
import { VisitorLog } from "./visitor-log";

export const STATS_DAYS = 30;

const visitors = new VisitorLog();

export function recordView(translationId: number, headers: Headers) {
  const userAgent = headers.get("user-agent") ?? "";
  if (isBot(userAgent)) return;

  const db = getDatabase();
  const now = new Date();
  if (!isOpen(db, translationId, now)) return;
  if (visitors.add({ ip: clientIp(headers), userAgent, translationId }, now)) {
    repository.addView(db, translationId, dayNumber(now));
  }
}

/** Faqat admin uchun: ruxsatni chaqiruvchi sahifa tekshiradi. */
export async function getStats() {
  await io();
  const db = getDatabase();
  const today = dayNumber(new Date());
  const since = today - STATS_DAYS + 1;
  const viewsByDay = new Map(
    repository.listDays(db, since).map(({ day, views }) => [day, views]),
  );
  return {
    days: Array.from({ length: STATS_DAYS }, (_, index) => ({
      day: since + index,
      views: viewsByDay.get(since + index) ?? 0,
    })),
    posts: repository.listPosts(db, since),
  };
}
