import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { emptyDocument, isEmptyDocument, parseDocument } from "./document";
import { PostBody } from "./post-body";

const src = `/media/${"a".repeat(32)}-1600.webp`;
const doc = (...content: object[]) => ({ type: "doc", content });
const text = (value: string, marks?: object[]) => ({
  type: "paragraph",
  content: [{ type: "text", text: value, ...(marks && { marks }) }],
});
const link = (href: string) =>
  doc(text("a", [{ type: "link", attrs: { href } }]));
const image = (attrs: object) => doc({ type: "image", attrs });

describe("parseDocument", () => {
  it("oddiy matn, havola va öz rasmimizni qabul qiladi", () => {
    for (const value of [
      emptyDocument,
      link("https://example.com"),
      link("/uz/post"),
      link("wiki/maqola"),
      image({ src }),
    ]) {
      expect(parseDocument(value)).not.toBeNull();
    }
  });

  it.each([
    ["notanish blok", doc({ type: "script" })],
    ["notög'ri tuzilma", doc({ type: "text", text: "a" })],
    ["javascript havola", link("javascript:alert(1)")],
    ["yashirilgan javascript", link("java\nscript:alert(1)")],
    ["notanish protokol", link("ftp://example.com")],
    ["begona rasm", image({ src: "https://example.com/a.png" })],
    ["hujjat emas", "matn"],
    ["null", null],
  ])("rad etadi: %s", (_name, value) => {
    expect(parseDocument(value)).toBeNull();
  });
});

it("bösh hujjatni taniydi", () => {
  expect(isEmptyDocument(emptyDocument)).toBe(true);
  expect(isEmptyDocument(doc(text("  ")))).toBe(true);
  expect(isEmptyDocument(doc(text("a")))).toBe(false);
  expect(isEmptyDocument(image({ src }))).toBe(false);
});

it("hujjatni HTML'ga xavfsiz aylantiradi", () => {
  const html = renderToStaticMarkup(
    <PostBody
      copyLabels={{ copy: "Nusxalash", copied: "Nusxalandi" }}
      content={doc(
        text("<b>x</b>", [{ type: "bold" }]),
        {
          type: "image",
          attrs: { src, alt: "Sensor", width: 1200, height: 600 },
        },
        { type: "codeBlock", content: [{ type: "text", text: "a < b" }] },
      )}
    />,
  );
  expect(html).toContain("<strong>&lt;b&gt;x&lt;/b&gt;</strong>");
  expect(html).toContain('alt="Sensor"');
  expect(html).toContain("-1600.webp 1200w");
  expect(html).toContain("a &lt; b");
});
