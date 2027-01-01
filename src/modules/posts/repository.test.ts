import { beforeEach, describe, expect, it } from "vitest";
import { type Database, openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";
import type { Locale } from "@/shared/i18n/locales";
import { listPublished } from "./repository";
import { posts, postTranslations } from "./schema";

const now = new Date("2027-01-01T12:00:00Z");

let db: Database;

function addPost(
  slug: string,
  publishedAt: Date | null,
  localeList: Locale[] = ["uz"],
) {
  const post = db
    .insert(posts)
    .values({ status: publishedAt ? "published" : "draft", publishedAt })
    .returning()
    .get();
  for (const locale of localeList) {
    db.insert(postTranslations)
      .values({
        postId: post.id,
        locale,
        slug,
        title: `${slug} ${locale}`,
        content: { type: "doc" },
      })
      .run();
  }
  return post;
}

const slugs = (locale: Locale, limit = 10) =>
  listPublished(db, { locale, now, limit }).map((post) => post.slug);

beforeEach(() => {
  db = openDatabase(":memory:");
  runMigrations(db);
});

describe("listPublished", () => {
  it("yangi postni birinchi qaytaradi va limitga amal qiladi", () => {
    addPost("eski", new Date("2026-12-01"));
    addPost("yangi", new Date("2026-12-31"));

    expect(slugs("uz")).toEqual(["yangi", "eski"]);
    expect(slugs("uz", 1)).toEqual(["yangi"]);
  });

  it("qoralama va vaqti kelmagan postni yashiradi", () => {
    addPost("qoralama", null);
    addPost("ertaga", new Date("2027-01-02"));
    addPost("hozir", now);

    expect(slugs("uz")).toEqual(["hozir"]);
  });

  it("faqat söralgan tilda yozilgan postni qaytaradi", () => {
    addPost("ikki-tilda", new Date("2026-12-01"), ["uz", "ru"]);
    addPost("faqat-uz", new Date("2026-12-02"));

    expect(slugs("ru")).toEqual(["ikki-tilda"]);
    expect(slugs("en")).toEqual([]);
  });
});

describe("baza cheklovlari", () => {
  it("bitta tilda bir xil slug'ga yöl qöymaydi", () => {
    addPost("bir-xil", now);
    expect(() => addPost("bir-xil", now)).toThrow(/UNIQUE/);
  });

  it("nashr sanasisiz nashr etilgan postga yöl qöymaydi", () => {
    expect(() =>
      db.insert(posts).values({ status: "published" }).run(),
    ).toThrow(/CHECK/);
  });

  it("post öchirilsa, tarjimalarini ham öchiradi", () => {
    addPost("post", now, ["uz", "en"]);
    db.delete(posts).run();
    expect(db.select().from(postTranslations).all()).toEqual([]);
  });
});
