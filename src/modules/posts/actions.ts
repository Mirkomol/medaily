"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getAdmin } from "@/modules/auth/session";
import { isMediaKey } from "@/modules/media/url";
import { getDatabase } from "@/shared/db/client";
import { locales } from "@/shared/i18n/locales";
import { parseDocument } from "./content/document";
import * as repository from "./repository";

// Action ochiq HTTP manzil kabi chaqirilishi mumkin: har biri ruxsatni va
// kelgan ma'lumotni özi tekshiradi.
type Failure = { ok: false; error: "signedOut" | "invalid" };

const id = z.number().int().positive();
const key = z.object({ postId: id, locale: z.enum(locales) });
const version = z.number().int().nonnegative();

const draft = z.object({
  title: z.string().max(300),
  excerpt: z.string().max(1000),
  content: z.unknown().transform((value, context) => {
    const content = parseDocument(value);
    if (content) return content;
    context.addIssue({ code: "custom", message: "Hujjat notög'ri" });
    return z.NEVER;
  }),
});

async function authorized<Input, Result>(
  schema: z.ZodType<Input>,
  input: unknown,
  run: (input: Input) => Result,
): Promise<Result | Failure> {
  if (!(await getAdmin())) return { ok: false, error: "signedOut" };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  return run(parsed.data);
}

export async function createPostAction() {
  return authorized(z.undefined(), undefined, () => ({
    ok: true as const,
    id: repository.createPost(getDatabase()),
  }));
}

export async function deletePostAction(input: unknown) {
  return authorized(id, input, (postId) => {
    repository.deletePost(getDatabase(), postId);
    refresh();
    return { ok: true as const };
  });
}

export async function saveDraftAction(input: unknown) {
  return authorized(z.object({ key, version, draft }), input, (data) =>
    repository.saveDraft(getDatabase(), data.key, data.version, data.draft),
  );
}

export async function changeSlugAction(input: unknown) {
  return authorized(
    z.object({ key, slug: z.string().max(300) }),
    input,
    (data) => repository.changeSlug(getDatabase(), data.key, data.slug),
  );
}

export async function publishAction(input: unknown) {
  return authorized(
    z.object({
      key,
      version,
      /** `null`: sana özgarmaydi, birinchi nashrda hozirgi vaqt olinadi. */
      publishedAt: z.union([z.date(), z.literal("now"), z.null()]),
    }),
    input,
    ({ key, version, publishedAt }) => {
      const now = new Date();
      return repository.publish(getDatabase(), key, {
        version,
        now,
        publishedAt: publishedAt === "now" ? now : publishedAt,
      });
    },
  );
}

export async function unpublishAction(input: unknown) {
  return authorized(key, input, (data) => {
    repository.unpublish(getDatabase(), data);
    return { ok: true as const };
  });
}

export async function setCoverAction(input: unknown) {
  return authorized(
    z.object({ postId: id, key: z.string().refine(isMediaKey).nullable() }),
    input,
    (data) => {
      repository.setCover(getDatabase(), data.postId, data.key);
      return { ok: true as const };
    },
  );
}

export async function setTagAction(input: unknown) {
  return authorized(
    z.object({ postId: id, tagId: id.nullable() }),
    input,
    (data) => {
      repository.setTag(getDatabase(), data.postId, data.tagId);
      return { ok: true as const };
    },
  );
}
