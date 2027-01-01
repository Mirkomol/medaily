import { beforeEach, describe, expect, it } from "vitest";
import { createPost, deletePost, saveDraft } from "@/modules/posts/repository";
import { type Database, openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";
import { MAX_TEXT_LENGTH } from "./limits";
import { newComment } from "./new-comment";
import { RateLimiter } from "./rate-limit";
import {
  addComment,
  approveComment,
  countPending,
  deleteComment,
  listApproved,
  listPending,
  listRecentApproved,
  MAX_PENDING,
} from "./repository";

const at = (minutes: number) => new Date(Date.UTC(2027, 0, 1, 12, minutes));

describe("newComment", () => {
  const parse = (name: string, text: string) =>
    newComment.safeParse({ translationId: 1, name, text, website: "" }).data;

  it("ortiqcha joy va körinmaydigan belgilarni olib tashlaydi", () => {
    expect(
      parse("  Ali\n\u202e Valiyev ", "Salom \r\n\r\n\r\n\r\ndunyo\u0000\n"),
    ).toMatchObject({ name: "Ali Valiyev", text: "Salom\n\ndunyo" });
  });

  it("bösh va juda uzun izohni qabul qilmaydi", () => {
    expect(parse("Ali", " \n ")).toBeUndefined();
    expect(parse("\u200f. ", "matn")).toBeUndefined();
    expect(parse("a".repeat(61), "matn")).toBeUndefined();
    expect(parse("Ali", "a".repeat(MAX_TEXT_LENGTH))).toBeDefined();
    expect(parse("Ali", "a".repeat(MAX_TEXT_LENGTH + 1))).toBeUndefined();
  });
});

it("RateLimiter vaqt oralig'ida faqat belgilangan sonni ötkazadi", () => {
  const limiter = new RateLimiter({ max: 2, window: 10 * 60 * 1000 });
  expect([0, 1, 2].map((minute) => limiter.take("a", at(minute)))).toEqual([
    true,
    true,
    false,
  ]);
  expect(limiter.take("b", at(2))).toBe(true);
  expect(limiter.take("a", at(10))).toBe(true);
  expect(limiter.take("a", at(10))).toBe(false);
});

describe("izohlar", () => {
  let db: Database;
  let postId: number;

  const add = (name: string, minute: number) =>
    addComment(db, { translationId: 1, name, text: "matn", now: at(minute) });
  const names = (list: { name: string }[]) => list.map(({ name }) => name);

  beforeEach(() => {
    db = openDatabase(":memory:");
    runMigrations(db);
    postId = createPost(db);
    saveDraft(db, { postId, locale: "uz" }, 0, {
      title: "Post",
      excerpt: "",
      content: { type: "doc" },
    });
  });

  it("faqat tasdiqlangach körinadi", () => {
    add("Ali", 0);
    add("Vali", 1);
    expect(listApproved(db, 1)).toEqual([]);
    expect(names(listPending(db))).toEqual(["Ali", "Vali"]);

    approveComment(db, 2, at(2));
    approveComment(db, 1, at(3));
    expect(names(listApproved(db, 1))).toEqual(["Ali", "Vali"]);
    expect(listApproved(db, 2)).toEqual([]);
    expect(names(listRecentApproved(db, { limit: 1, offset: 0 }))).toEqual([
      "Vali",
    ]);
    expect(countPending(db)).toBe(0);
  });

  it("öchiriladi, post öchsa ham qolmaydi", () => {
    add("Ali", 0);
    add("Vali", 0);
    deleteComment(db, 1);
    expect(names(listPending(db))).toEqual(["Vali"]);
    deletePost(db, postId);
    expect(countPending(db)).toBe(0);
  });

  it("navbat tölsa, yangi izoh qabul qilinmaydi", () => {
    for (let n = 0; n < MAX_PENDING; n++) expect(add("Ali", 0)).toBe(true);
    expect(add("Vali", 1)).toBe(false);
    deleteComment(db, 1);
    expect(add("Vali", 1)).toBe(true);
  });
});
