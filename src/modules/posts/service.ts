import "server-only";
import { io } from "next/cache";
import { getDatabase } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";
import { listPublished, type PostSummary } from "./repository";

const LATEST_LIMIT = 20;

export async function getLatestPosts(locale: Locale): Promise<PostSummary[]> {
  // better-sqlite3 sinxron: io() bölmasa, Next.js sörovni build paytida
  // bajarib, natijani sahifaga doimiy yozib qöyadi.
  await io();
  return listPublished(getDatabase(), {
    locale,
    now: new Date(),
    limit: LATEST_LIMIT,
  });
}
