import { beforeEach, describe, expect, it } from "vitest";
import { type Database, openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";
import type { Locale } from "@/shared/i18n/locales";
import { emptyDocument } from "./content/document";
import {
  changeSlug,
  createPost,
  deletePost,
  getForEditor,
  listForAdmin,
  listPublished,
  listTags,
  publish,
  saveDraft,
  setTag,
  unpublish,
} from "./repository";
import { postRevisions, postTranslations, slugRedirects } from "./schema";

const now = new Date("2027-01-01T12:00:00Z");
const uz = (postId: number) => ({ postId, locale: "uz" as const });

const body = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});
const draft = (title: string, text = "matn") => ({
  title,
  excerpt: "",
  content: body(text),
});

let db: Database;

function addPublished(
  title: string,
  publishedAt: Date | null = null,
  locales: Locale[] = ["uz"],
) {
  const postId = createPost(db);
  for (const locale of locales) {
    saveDraft(db, { postId, locale }, 0, draft(title));
    publish(db, { postId, locale }, { version: 1, publishedAt, now });
  }
  return postId;
}

const titles = (locale: Locale = "uz", at = now, limit = 10) =>
  listPublished(db, { locale, now: at, limit }).map((post) => post.title);
const current = (postId: number) => getForEditor(db, postId)?.translations[0];

beforeEach(() => {
  db = openDatabase(":memory:");
  runMigrations(db);
});

describe("listPublished", () => {
  it("yangi postni birinchi qaytaradi va limitga amal qiladi", () => {
    addPublished("Eski", new Date("2026-12-01"));
    addPublished("Yangi", new Date("2026-12-31"));
    expect(titles()).toEqual(["Yangi", "Eski"]);
    expect(titles("uz", now, 1)).toEqual(["Yangi"]);
  });

  it("qoralamani yashiradi, rejalashtirilgan post vaqti kelganda chiqadi", () => {
    saveDraft(db, uz(createPost(db)), 0, draft("Qoralama"));
    addPublished("Ertaga", new Date("2027-01-02T12:00:00Z"));
    expect(titles()).toEqual([]);
    expect(titles("uz", new Date("2027-01-02T12:00:00Z"))).toEqual(["Ertaga"]);
  });

  it("faqat söralgan tilda nashr etilgan postni qaytaradi", () => {
    addPublished("Ikki tilda", now, ["uz", "ru"]);
    addPublished("Faqat uz", now);
    expect(titles("ru")).toEqual(["Ikki tilda"]);
    expect(titles("en")).toEqual([]);
  });
});

describe("saveDraft", () => {
  it("eski versiyadan kelgan matn yangisining ustidan yozilmaydi", () => {
    const key = uz(createPost(db));
    expect(saveDraft(db, key, 0, draft("A"))).toEqual({ ok: true, version: 1 });
    expect(saveDraft(db, key, 1, draft("B"))).toEqual({ ok: true, version: 2 });

    const stale = { ok: false, error: "conflict" };
    expect(saveDraft(db, key, 1, draft("Eski oyna"))).toEqual(stale);
    expect(saveDraft(db, key, 0, draft("Eski oyna"))).toEqual(stale);
    expect(current(key.postId)?.title).toBe("B");
  });

  it("javobi yöqolgan saqlash qayta yuborilsa, ziddiyat hisoblanmaydi", () => {
    const key = uz(createPost(db));
    saveDraft(db, key, 0, draft("A"));
    expect(saveDraft(db, key, 0, draft("A"))).toEqual({ ok: true, version: 1 });
  });

  it("öchirilgan postga yozmaydi", () => {
    expect(saveDraft(db, uz(99), 0, draft("A"))).toEqual({
      ok: false,
      error: "notFound",
    });
  });

  it("nashr etilgan post tahriri qayta nashr etilmaguncha saytga chiqmaydi", () => {
    const id = addPublished("Birinchi");
    expect(current(id)?.changed).toBe(false);

    saveDraft(db, uz(id), 1, draft("Ikkinchi"));
    expect(titles()).toEqual(["Birinchi"]);
    expect(current(id)?.changed).toBe(true);

    publish(db, uz(id), { version: 2, publishedAt: null, now });
    expect(titles()).toEqual(["Ikkinchi"]);
    expect(current(id)?.changed).toBe(false);
  });
});

describe("publish", () => {
  it("sarlavhasiz, bösh yoki eskirgan matnni nashr etmaydi", () => {
    const key = uz(createPost(db));
    const attempt = (version: number) =>
      publish(db, key, { version, publishedAt: null, now });

    expect(attempt(0)).toEqual({ ok: false, error: "notFound" });
    saveDraft(db, key, 0, draft(" "));
    expect(attempt(1)).toEqual({ ok: false, error: "titleEmpty" });
    saveDraft(db, key, 1, { ...draft("A"), content: emptyDocument });
    expect(attempt(2)).toEqual({ ok: false, error: "bodyEmpty" });
    saveDraft(db, key, 2, draft("A"));
    expect(attempt(2)).toEqual({ ok: false, error: "conflict" });
    expect(titles()).toEqual([]);
  });

  it("qayta nashrda birinchi sana saqlanadi", () => {
    const first = new Date("2026-12-01");
    const id = addPublished("A", first);
    publish(db, uz(id), { version: 1, publishedAt: null, now });
    expect(current(id)?.publishedAt).toEqual(first);
  });

  it("bir xil sarlavhaga boshqa havola beradi", () => {
    const first = addPublished("Bir xil");
    const second = addPublished("Bir xil");
    expect(current(first)?.slug).toBe("bir-xil");
    expect(current(second)?.slug).toBe("bir-xil-2");
  });

  it("saytdan olingan post yashirinadi, matni va havolasi qoladi", () => {
    const id = addPublished("Post");
    unpublish(db, uz(id));
    expect(titles()).toEqual([]);
    expect(current(id)).toMatchObject({
      title: "Post",
      slug: "post",
      publishedAt: null,
      changed: false,
    });
  });
});

describe("changeSlug", () => {
  it("nashr etilgan postning eski havolasini saqlaydi", () => {
    const id = addPublished("Eski nom");
    expect(changeSlug(db, uz(id), "Yangi nom")).toEqual({
      ok: true,
      slug: "yangi-nom",
    });
    expect(db.select().from(slugRedirects).all()).toMatchObject([
      { locale: "uz", slug: "eski-nom" },
    ]);

    changeSlug(db, uz(id), "eski-nom");
    expect(db.select().from(slugRedirects).all()).toMatchObject([
      { slug: "yangi-nom" },
    ]);
  });

  it("boshqa postning joriy yoki eski havolasini bermaydi", () => {
    const first = addPublished("Birinchi");
    changeSlug(db, uz(first), "asosiy");
    const second = addPublished("Ikkinchi");
    const taken = { ok: false, error: "slugTaken" };
    expect(changeSlug(db, uz(second), "asosiy")).toEqual(taken);
    expect(changeSlug(db, uz(second), "birinchi")).toEqual(taken);
    expect(changeSlug(db, uz(second), "!!!")).toEqual({
      ok: false,
      error: "slugEmpty",
    });
  });

  it("qoralama havolasi uchun yönaltirish yaratmaydi", () => {
    const key = uz(createPost(db));
    saveDraft(db, key, 0, draft("A"));
    changeSlug(db, key, "bir");
    changeSlug(db, key, "ikki");
    expect(db.select().from(slugRedirects).all()).toEqual([]);
  });
});

describe("boshqaruv röyxati", () => {
  it("bösh postni ham, har bir tilning holatini ham körsatadi", () => {
    const empty = createPost(db);
    const id = addPublished("Post", now, ["uz", "ru"]);
    saveDraft(db, uz(id), 1, draft("Özgardi"));

    const list = listForAdmin(db);
    expect(list.find((post) => post.id === empty)?.translations).toEqual([]);
    expect(list.find((post) => post.id === id)?.translations).toMatchObject([
      { locale: "uz", title: "Özgardi", changed: true },
      { locale: "ru", title: "Post", changed: false },
    ]);
  });

  it("post öchirilsa, unga tegishli hamma narsa öchadi", () => {
    const id = addPublished("Post", now, ["uz", "en"]);
    changeSlug(db, uz(id), "boshqa");
    setTag(db, id, listTags(db, "uz")[0].id);
    deletePost(db, id);
    for (const table of [postTranslations, postRevisions, slugRedirects]) {
      expect(db.select().from(table).all()).toEqual([]);
    }
  });

  it("mavzu almashtiriladi va olib tashlanadi", () => {
    const id = createPost(db);
    const [first, second] = listTags(db, "ru");
    setTag(db, id, first.id);
    setTag(db, id, second.id);
    expect(getForEditor(db, id)?.tagId).toBe(second.id);
    setTag(db, id, null);
    expect(getForEditor(db, id)?.tagId).toBeNull();
  });
});

it("baza sanasi bor, lekin nusxasi yöq nashrga yöl qöymaydi", () => {
  const key = uz(createPost(db));
  saveDraft(db, key, 0, draft("A"));
  expect(() =>
    db.update(postTranslations).set({ publishedAt: now }).run(),
  ).toThrow(/CHECK/);
});
