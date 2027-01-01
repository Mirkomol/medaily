import type { JSONContent } from "@tiptap/core";
import { expect, it } from "vitest";
import { plainText, readingMinutes, summarize } from "./text";

const text = (value: string): JSONContent => ({ type: "text", text: value });
const block = (type: string, ...content: JSONContent[]) => ({ type, content });
const doc = (...content: JSONContent[]) => block("doc", ...content);

it("bloklar orasida söz yopishib qolmaydi, söz ichi bölinmaydi", () => {
  const list = block(
    "bulletList",
    block("listItem", block("paragraph", text("bir"))),
    block("listItem", block("paragraph", text("ik"), text("ki"))),
  );
  expect(plainText(list)).toBe("bir ikki");
});

it("öqish vaqti kamida bir daqiqa", () => {
  const long = (count: number) =>
    doc(block("paragraph", text("söz ".repeat(count))));
  expect(readingMinutes(doc({ type: "image" }))).toBe(1);
  expect(readingMinutes(long(200))).toBe(1);
  expect(readingMinutes(long(900))).toBe(5);
});

it("qisqa matn sarlavha va kodni olmaydi, sözni yarmidan kesmaydi", () => {
  const content = doc(
    block("heading", text("Kirish")),
    block("codeBlock", text("let a = 1")),
    block("paragraph", text("Matn boshi.")),
  );
  expect(summarize(content)).toBe("Matn boshi.");

  const long = summarize(doc(block("paragraph", text("mavzu ".repeat(60)))));
  expect(long).toMatch(/^(mavzu )+mavzu…$/);
  expect(long.length).toBeLessThanOrEqual(181);
  expect(
    summarize(doc(block("paragraph", text("a".repeat(500))))),
  ).toHaveLength(181);
});
