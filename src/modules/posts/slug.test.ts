import { expect, it } from "vitest";
import { slugify } from "./slug";

it.each([
  [
    "Masofa sensori sovuqda nega adashadi",
    "masofa-sensori-sovuqda-nega-adashadi",
  ],
  ["Öqish va o'rganish: g'oya №5", "oqish-va-organish-goya-no5"],
  ["Почему щётка жужжит?", "pochemu-schyotka-zhuzhzhit"],
  ["Ўзбекча сўз", "ozbekcha-soz"],
  ["  --Salom!!  ", "salom"],
  ["日本", ""],
])("%s -> %s", (title, slug) => {
  expect(slugify(title)).toBe(slug);
});

it("uzun sarlavhani söz chegarasida qisqartiradi", () => {
  const slug = slugify("juda uzun sarlavha ".repeat(10));
  expect(slug.length).toBeLessThanOrEqual(80);
  expect(slug).toMatch(/(juda|uzun|sarlavha)$/);
  expect(slugify("a".repeat(100))).toBe("a".repeat(80));
});
