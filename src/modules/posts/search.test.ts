import { beforeEach, expect, it } from "vitest";
import { clearIndex, findMatches } from "@/modules/search/repository";
import { type Database, openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";
import type { Locale } from "@/shared/i18n/locales";
import {
  createPost,
  deletePost,
  publish,
  rebuildSearchIndex,
  saveDraft,
  unpublish,
} from "./repository";

const now = new Date("2027-01-01T12:00:00Z");
let db: Database;

const draft = (title: string, text: string) => ({
  title,
  excerpt: "",
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  },
});

/** Post har testda bitta tilda, shuning uchun nusxa raqami post raqamiga teng. */
function add(title: string, text: string, locale: Locale = "uz") {
  const key = { postId: createPost(db), locale };
  saveDraft(db, key, 0, draft(title, text));
  publish(db, key, { version: 1, publishedAt: now, now });
  return key;
}

const find = (query: string, locale: Locale = "uz") =>
  findMatches(db, { locale, query });

beforeEach(() => {
  db = openDatabase(":memory:");
  runMigrations(db);
});

it("sarlavhadagi söz matndagisidan oldin turadi", () => {
  const inText = add("Boshqa mavzu", "Sensorni sozlash haqida");
  const inTitle = add("Sensor", "Uzun matn, boshqa gaplar");
  expect(find("sensor")).toEqual([inTitle.postId, inText.postId]);
});

it("hamma sözi bor post, faqat söralgan tilda topiladi", () => {
  const post = add("Masofa sensori", "Sovuqda nega adashadi");
  add("Masofa sensori", "Sovuqda", "ru");
  expect(find("sovuq masofa")).toEqual([post.postId]);
  expect(find("sovuq issiq")).toEqual([]);
  expect(find("masofa", "en")).toEqual([]);
});

it("qoralama topilmaydi, tahrir faqat nashrdan keyin topiladi", () => {
  const post = add("Eski", "matn");
  saveDraft(db, post, 1, draft("Yangi", "matn"));
  expect(find("yangi")).toEqual([]);
  publish(db, post, { version: 2, publishedAt: null, now });
  expect(find("yangi")).toEqual([post.postId]);
  expect(find("eski")).toEqual([]);
});

it("saytdan olingan va öchirilgan post topilmaydi", () => {
  unpublish(db, add("Olingan", "matn"));
  deletePost(db, add("Öchirilgan", "matn").postId);
  expect(find("matn")).toEqual([]);
});

it("qayta tuzilgan jadvalda faqat nashr etilgan nusxa böladi", () => {
  const post = add("Nashr", "yo'q");
  saveDraft(db, post, 1, draft("Qoralama", "yo'q"));
  unpublish(db, add("Olingan", "yo'q"));
  clearIndex(db);
  rebuildSearchIndex(db);
  rebuildSearchIndex(db);
  expect(find("yöq")).toEqual([post.postId]);
  expect(find("qoralama")).toEqual([]);
});
