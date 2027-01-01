import { describe, expect, it } from "vitest";
import { createPost, saveDraft } from "@/modules/posts/repository";
import { openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";
import { isBot } from "./bot";
import { addView, listDays, listPosts } from "./repository";
import { VisitorLog } from "./visitor-log";

describe("VisitorLog", () => {
  const ali = { ip: "1.1.1.1", userAgent: "Chrome", translationId: 1 };
  const today = new Date("2027-01-01T12:00:00Z");

  it("bir odam bir postni bir kunda bir marta öqigan hisoblanadi", () => {
    const log = new VisitorLog();
    expect(log.add(ali, today)).toBe(true);
    expect(log.add(ali, today)).toBe(false);
    expect(log.add({ ...ali, translationId: 2 }, today)).toBe(true);
    expect(log.add({ ...ali, ip: "2.2.2.2" }, today)).toBe(true);
    expect(log.add({ ...ali, userAgent: "Safari" }, today)).toBe(true);
  });

  it("Toshkentda yangi kun boshlansa, qaytadan sanaydi", () => {
    const log = new VisitorLog();
    log.add(ali, today);
    expect(log.add(ali, new Date("2027-01-01T18:59:59Z"))).toBe(false);
    expect(log.add(ali, new Date("2027-01-01T19:00:00Z"))).toBe(true);
  });

  it("joy tugasa, sanash töxtaydi", () => {
    const log = new VisitorLog(1);
    log.add(ali, today);
    expect(log.add({ ...ali, ip: "2.2.2.2" }, today)).toBe(false);
  });
});

it("qidiruv dasturlari öquvchi emas, Cubot telefoni esa öquvchi", () => {
  const bots = ["", "Googlebot/2.1", "HeadlessChrome/149", "TelegramBot"];
  expect(bots.map(isBot)).toEqual([true, true, true, true]);
  expect(isBot("Mozilla/5.0 (Linux; Android 14; CUBOT X70) Chrome/149")).toBe(
    false,
  );
});

it("öqishlar kun va post böyicha yig'iladi", () => {
  const db = openDatabase(":memory:");
  runMigrations(db);
  for (const title of ["Birinchi", "Ikkinchi"]) {
    saveDraft(db, { postId: createPost(db), locale: "uz" }, 0, {
      title,
      excerpt: "",
      content: { type: "doc" },
    });
  }
  for (const day of [1, 1, 1, 11]) addView(db, 1, day);
  for (const day of [10, 11]) addView(db, 2, day);

  expect(listDays(db, 10)).toEqual([
    { day: 10, views: 1 },
    { day: 11, views: 2 },
  ]);
  expect(listPosts(db, 10)).toEqual([
    { translationId: 2, recent: 2, total: 2 },
    { translationId: 1, recent: 1, total: 4 },
  ]);
});
