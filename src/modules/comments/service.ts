import "server-only";
import { io } from "next/cache";
import { getDatabase } from "@/shared/db/client";
import * as repository from "./repository";

const PAGE_SIZE = 20;

export async function getComments(translationId: number) {
  await io();
  return repository.listApproved(getDatabase(), translationId);
}

// Quyidagilar faqat admin uchun: ruxsatni chaqiruvchi tekshiradi.

export async function getPendingCount() {
  await io();
  return repository.countPending(getDatabase());
}

/** Tasdiq kutayotganlar birinchi sahifada, hammasi birga chiqadi. */
export async function getAdminComments(page: number) {
  await io();
  const db = getDatabase();
  const approved = repository.listRecentApproved(db, {
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  return {
    pending: page === 1 ? repository.listPending(db) : [],
    approved: approved.slice(0, PAGE_SIZE),
    hasOlder: approved.length > PAGE_SIZE,
  };
}
