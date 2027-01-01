import { expect, it } from "vitest";
import { formatDate, formatMonth, monthDay } from "./format-date";

const date = new Date("2026-12-31T19:05:00Z");

it("sanani Toshkent vaqtida, har tilda öz qoidasi bilan yozadi", () => {
  expect(formatDate(date, "uz")).toBe("1-yanvar, 2027");
  expect(formatDate(date, "uz", { time: true })).toBe("1-yanvar, 2027, 00:05");
  expect(formatDate(date, "en")).toBe("January 1, 2027");
  expect(formatDate(date, "ru")).toMatch(/^1 января 2027/);
});

it("oy nomi bosh harf bilan, oy kuni Toshkent vaqtida", () => {
  expect(formatMonth(0, "uz")).toBe("Yanvar");
  expect(formatMonth(11, "ru")).toBe("Декабрь");
  expect(monthDay(date)).toEqual({ number: 1, monthLength: 31 });
  expect(monthDay(new Date("2028-02-29T10:00:00Z"))).toEqual({
    number: 29,
    monthLength: 29,
  });
});
