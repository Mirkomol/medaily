import { beforeEach, describe, expect, it } from "vitest";
import { type Database, openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";
import type { Locale } from "@/shared/i18n/locales";
import {
  findPublished,
  findTag,
  listAddresses,
  listPublished,
  listPublishedDates,
  listUsedTags,
  resolveSlug,
} from "./published-repository";
import {
  changeSlug,
  createPost,
  listTags,
  publish,
  saveDraft,
  setTag,
  unpublish,
} from "./repository";

const now = new Date("2027-01-01T12:00:00Z");
const tomorrow = new Date("2027-01-02T12:00:00Z");

let db: Database;

const draft = (title: string, text = "matn") => ({
  title,
  excerpt: "",
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  },
});

function add(title: string, publishedAt = now, locales: Locale[] = ["uz"]) {
  const postId = createPost(db);
  for (const locale of locales) {
    saveDraft(db, { postId, locale }, 0, draft(title));
    publish(db, { postId, locale }, { version: 1, publishedAt, now });
  }
  return postId;
}

const uz = (postId: number) => ({ postId, locale: "uz" as const });
const list = (options = {}) =>
  listPublished(db, { locale: "uz", now, limit: 10, ...options }).map(
    (post) => post.title,
  );
const resolve = (slug: string, at = now, locale: Locale = "uz") =>
  resolveSlug(db, { slug, locale, now: at });

beforeEach(() => {
  db = openDatabase(":memory:");
  runMigrations(db);
});

describe("listPublished", () => {
  it("yangi postni birinchi qaytaradi, sahifalarga bölinadi", () => {
    add("Eski", new Date("2026-12-01"));
    add("Yangi", new Date("2026-12-31"));
    expect(list()).toEqual(["Yangi", "Eski"]);
    expect(list({ limit: 1 })).toEqual(["Yangi"]);
    expect(list({ limit: 1, offset: 1 })).toEqual(["Eski"]);
  });

  it("qoralamani yashiradi, rejalashtirilgan post vaqti kelganda chiqadi", () => {
    saveDraft(db, uz(createPost(db)), 0, draft("Qoralama"));
    add("Ertaga", tomorrow);
    expect(list()).toEqual([]);
    expect(list({ now: tomorrow })).toEqual(["Ertaga"]);
  });

  it("faqat söralgan til va mavzudagi postni qaytaradi", () => {
    const both = add("Ikki tilda", now, ["uz", "ru"]);
    add("Faqat uz");
    const [tag] = listTags(db, "uz");
    setTag(db, both, tag.id);
    expect(list({ locale: "ru" })).toEqual(["Ikki tilda"]);
    expect(list({ locale: "en" })).toEqual([]);
    expect(list({ tag: "dasturlash-va-ai" })).toEqual(["Ikki tilda"]);
    expect(list({ tag: "hayot" })).toEqual([]);
  });

  it("qisqa matn yozilmagan bölsa, post boshidan oladi", () => {
    add("Post");
    expect(listPublished(db, { locale: "uz", now, limit: 1 })[0]).toMatchObject(
      { excerpt: "matn", minutes: 1, tag: null },
    );
  });
});

describe("findPublished", () => {
  it("nashrdan keyingi tahrirni emas, nashr etilgan nusxani beradi", () => {
    const id = add("Birinchi");
    saveDraft(db, uz(id), 1, draft("Tahrir"));
    expect(
      findPublished(db, { locale: "uz", slug: "birinchi", now })?.title,
    ).toBe("Birinchi");
  });

  it("faqat ochiq tarjimalarni sanaydi", () => {
    const id = add("Post", now, ["uz", "ru"]);
    saveDraft(db, { postId: id, locale: "en" }, 0, draft("Draft"));
    const languages = () =>
      findPublished(db, {
        locale: "uz",
        slug: "post",
        now,
      })?.languages.map(({ locale }) => locale);
    expect(languages()).toEqual(["uz", "ru"]);
    unpublish(db, { postId: id, locale: "ru" });
    expect(languages()).toEqual(["uz"]);
  });

  it("boshqa tildagi yoki vaqti kelmagan postni topmaydi", () => {
    add("Ertaga", tomorrow);
    const find = (locale: Locale, at: Date) =>
      findPublished(db, { locale, slug: "ertaga", now: at });
    expect(find("uz", now)).toBeNull();
    expect(find("ru", tomorrow)).toBeNull();
    expect(find("uz", tomorrow)?.title).toBe("Ertaga");
  });
});

describe("resolveSlug", () => {
  it("eski havolani joriysiga, notanishini hech qayerga yönaltiradi", () => {
    const id = add("Bir");
    changeSlug(db, uz(id), "ikki");
    changeSlug(db, uz(id), "uch");
    expect(resolve("uch")).toEqual({ slug: "uch", moved: false });
    expect(resolve("bir")).toEqual({ slug: "uch", moved: true });
    expect(resolve("ikki")).toEqual({ slug: "uch", moved: true });
    expect(resolve("bir", now, "ru")).toBeNull();
    expect(resolve("yoq")).toBeNull();
  });

  it("yopiq post eski havolasidan ham bilinmaydi", () => {
    const id = add("Bir", tomorrow);
    changeSlug(db, uz(id), "ikki");
    expect(resolve("ikki")).toBeNull();
    expect(resolve("bir")).toBeNull();
    expect(resolve("bir", tomorrow)).toEqual({ slug: "ikki", moved: true });
    unpublish(db, uz(id));
    expect(resolve("bir", tomorrow)).toBeNull();
  });
});

it("faqat ochiq posti bor mavzular chiqadi", () => {
  const [ai, electronics] = listTags(db, "uz");
  setTag(db, add("Ochiq"), electronics.id);
  setTag(db, add("Ertaga", tomorrow), ai.id);
  const used = (locale: Locale) => listUsedTags(db, { locale, now });
  expect(used("uz")).toEqual([{ slug: "elektronika", name: "Elektronika" }]);
  expect(used("ru")).toEqual([]);
  expect(findTag(db, { slug: "elektronika", locale: "en" })?.name).toBe(
    "Electronics",
  );
  expect(findTag(db, { slug: "yoq", locale: "en" })).toBeNull();
});

it("faollik va sitemap faqat ochiq postlardan yig'iladi", () => {
  add("Eski", new Date("2026-01-01"));
  const id = add("Yangi", now, ["uz", "en"]);
  add("Ertaga", tomorrow);
  const since = new Date("2026-12-01");
  expect(listPublishedDates(db, { locale: "uz", now, since })).toEqual([now]);
  expect(
    listAddresses(db, now).filter((row) => row.postId === id),
  ).toHaveLength(2);
  expect(listAddresses(db, now)).toHaveLength(3);
});
