import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { locales } from "./locales";

const flatten = (value: object, prefix = ""): [string, string][] =>
  Object.entries(value).flatMap(([key, item]) =>
    typeof item === "string"
      ? [[prefix + key, item] as [string, string]]
      : flatten(item, `${prefix}${key}.`),
  );

const load = (locale: string) =>
  flatten(JSON.parse(readFileSync(`./messages/${locale}.json`, "utf8")));

describe("tarjima fayllari", () => {
  const expected = load("uz").map(([key]) => key);

  it.each(locales)("%s: kalitlar bir xil va bösh matn yöq", (locale) => {
    const entries = load(locale);
    expect(entries.map(([key]) => key)).toEqual(expected);
    expect(entries.filter(([, text]) => !text.trim())).toEqual([]);
  });

  it("özbekcha matnda o' örniga ö yoziladi", () => {
    const wrong = load("uz").filter(([, text]) => /o['‘’ʻʼ`]/i.test(text));
    expect(wrong).toEqual([]);
  });
});
