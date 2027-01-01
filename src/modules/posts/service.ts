import "server-only";
import { io } from "next/cache";
import { getDatabase } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";
import * as repository from "./repository";

const LATEST_LIMIT = 20;

export async function getLatestPosts(locale: Locale) {
  // better-sqlite3 sinxron: io() bölmasa, Next.js sörovni build paytida
  // bajarib, natijani sahifaga doimiy yozib qöyadi.
  await io();
  return repository.listPublished(getDatabase(), {
    locale,
    now: new Date(),
    limit: LATEST_LIMIT,
  });
}

// Quyidagilar faqat admin uchun: ruxsatni chaqiruvchi sahifa tekshiradi.

export async function getAdminPosts() {
  await io();
  return repository.listForAdmin(getDatabase());
}

export async function getEditorPost(id: number) {
  await io();
  return repository.getForEditor(getDatabase(), id);
}

export async function getTags(locale: Locale) {
  await io();
  return repository.listTags(getDatabase(), locale);
}
