import { describe, expect, it } from "vitest";
import { foldText, toMatchQuery } from "./fold";

describe("foldText", () => {
  it.each(["Yöq", "yo'q", "yo‘q", "yoʻq", "YO`Q", "yo\u0308q"])(
    "%s bir xil yoziladi",
    (text) => expect(foldText(text)).toBe("yoq"),
  );

  it("tutuq belgisi va g' ham hisobga olinmaydi", () => {
    expect(foldText("Ma'lumot, tog'ri, toʻgʻri")).toBe("malumot, togri, togri");
  });

  it("ruscha ё va е bir xil", () => {
    expect(foldText("Ёлка")).toBe(foldText("елка"));
  });
});

describe("toMatchQuery", () => {
  it("har sözning boshi izlanadi, bitta harf esa aynan", () => {
    expect(toMatchQuery("Masofa sensori C")).toBe('"masofa"* "sensori"* "c"');
  });

  it("FTS5 belgilari sörovni buzmaydi", () => {
    expect(toMatchQuery('a" OR title:* (b) -NEAR')).toBe(
      '"a" "or"* "title"* "b" "near"*',
    );
    expect(toMatchQuery(" \"*' ")).toBeNull();
  });
});
