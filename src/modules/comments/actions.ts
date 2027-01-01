"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { authorized } from "@/modules/auth/authorized";
import { isOpen } from "@/modules/posts/published-repository";
import { clientIp } from "@/shared/client-ip";
import { getDatabase } from "@/shared/db/client";
import { newComment } from "./new-comment";
import { RateLimiter } from "./rate-limit";
import * as repository from "./repository";

const limiter = new RateLimiter({ max: 5, window: 10 * 60 * 1000 });

export type AddCommentResult =
  { ok: true } | { ok: false; error: "invalid" | "tooMany" | "closed" };

/** Yagona ochiq action: uni kirmagan odam chaqiradi. */
export async function addCommentAction(
  input: unknown,
): Promise<AddCommentResult> {
  const parsed = newComment.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { website, ...comment } = parsed.data;
  // Spam dasturi rad etilganini bilmasin, aks holda boshqa yöl izlaydi.
  if (website) return { ok: true };

  const db = getDatabase();
  const now = new Date();
  if (!isOpen(db, comment.translationId, now)) {
    return { ok: false, error: "closed" };
  }
  const isAccepted =
    limiter.take(clientIp(await headers()), now) &&
    repository.addComment(db, { ...comment, now });
  return isAccepted ? { ok: true } : { ok: false, error: "tooMany" };
}

const id = z.number().int().positive();

export async function approveCommentAction(input: unknown) {
  return authorized(id, input, (commentId) => {
    repository.approveComment(getDatabase(), commentId, new Date());
    refresh();
    return { ok: true as const };
  });
}

export async function deleteCommentAction(input: unknown) {
  return authorized(id, input, (commentId) => {
    repository.deleteComment(getDatabase(), commentId);
    refresh();
    return { ok: true as const };
  });
}
