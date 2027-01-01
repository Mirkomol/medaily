import "server-only";
import { io } from "next/cache";
import { cache } from "react";
import { findMatches } from "@/modules/search/repository";
import { getDatabase } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";
import { ACTIVITY_DAYS, buildActivity } from "./activity";
import * as published from "./published-repository";
import * as repository from "./repository";

const PAGE_SIZE = 20;
const DAY = 24 * 60 * 60 * 1000;

// better-sqlite3 sinxron: io() bölmasa, Next.js sörovni build paytida
// bajarib, natijani sahifaga doimiy yozib qöyadi.

type Scope = { locale: Locale; tag?: string };

export async function getPostPage({
  page,
  ...scope
}: Scope & { page: number }) {
  await io();
  const posts = published.listPublished(getDatabase(), {
    ...scope,
    now: new Date(),
    // Bitta ortiqcha post keyingi sahifa borligini bildiradi.
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  return {
    posts: posts.slice(0, PAGE_SIZE),
    hasOlder: posts.length > PAGE_SIZE,
  };
}

/** Qidiruv natijalari: eng mos post birinchi. */
export async function searchPosts({
  locale,
  query,
  page,
}: {
  locale: Locale;
  query: string;
  page: number;
}) {
  await io();
  const db = getDatabase();
  const now = new Date();
  const ids = published.filterOpen(db, findMatches(db, { locale, query }), now);
  const shown = ids.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const posts = published.listPublished(db, {
    locale,
    now,
    ids: shown,
    limit: PAGE_SIZE,
  });
  return {
    posts: posts.sort(
      (a, b) => shown.indexOf(a.translationId) - shown.indexOf(b.translationId),
    ),
    total: ids.length,
    hasOlder: ids.length > page * PAGE_SIZE,
  };
}

export async function getActivity(scope: Scope) {
  await io();
  const now = new Date();
  const dates = published.listPublishedDates(getDatabase(), {
    ...scope,
    now,
    since: new Date(now.getTime() - ACTIVITY_DAYS * DAY),
  });
  return buildActivity(dates, now, scope.locale);
}

/** Sahifa ham, uning metadata'si ham sörasa, baza bir marta öqiladi. */
export const getPost = cache(async (locale: Locale, slug: string) => {
  await io();
  return published.findPublished(getDatabase(), {
    locale,
    slug,
    now: new Date(),
  });
});

export const getTag = cache(async (locale: Locale, slug: string) => {
  await io();
  return published.findTag(getDatabase(), { locale, slug });
});

export async function getUsedTags(locale: Locale) {
  await io();
  return published.listUsedTags(getDatabase(), { locale, now: new Date() });
}

export async function getAddresses() {
  await io();
  return published.listAddresses(getDatabase(), new Date());
}

// Quyidagilar faqat admin uchun: ruxsatni chaqiruvchi sahifa tekshiradi.

export async function getAdminPosts() {
  await io();
  return repository.listForAdmin(getDatabase());
}

/** Kalit: postning bitta tildagi nusxasi (`translationId`). */
export async function getPostTitles(ids: number[]) {
  await io();
  const titles = repository.listTitles(getDatabase(), ids, new Date());
  return new Map(titles.map((post) => [post.id, post]));
}

export async function getEditorPost(id: number) {
  await io();
  return repository.getForEditor(getDatabase(), id);
}

export async function getTags(locale: Locale) {
  await io();
  return repository.listTags(getDatabase(), locale);
}
