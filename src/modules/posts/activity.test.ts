import { expect, it } from "vitest";
import { ACTIVITY_DAYS, activityDay, buildActivity } from "./activity";

const now = new Date("2027-03-31T12:00:00+05:00");

it("bugungi post oxirgi kunga, 90 kundan eskisi hech qayerga tushmaydi", () => {
  expect(activityDay(now, now)).toBe(ACTIVITY_DAYS - 1);
  expect(activityDay(new Date("2027-01-01T00:00:00+05:00"), now)).toBe(0);
  expect(activityDay(new Date("2026-12-31T23:59:00+05:00"), now)).toBeNull();
});

it("kun Toshkent vaqti böyicha almashadi", () => {
  const midnight = new Date("2027-03-30T19:00:00Z");
  expect(activityDay(midnight, now)).toBe(89);
  expect(activityDay(new Date(midnight.getTime() - 1), now)).toBe(88);
});

it("bir kundagi postlar bitta chiziq, oylar öz joyida", () => {
  const day = new Date("2027-02-02T10:00:00+05:00");
  expect(buildActivity([day, day], now, "uz")).toEqual({
    days: [32],
    months: [
      { day: 0, name: "Yanvar" },
      { day: 31, name: "Fevral" },
      { day: 59, name: "Mart" },
    ],
  });
});

it("oy oxiridan boshlansa, yozuvlar ustma-ust tushmaydi", () => {
  const { months } = buildActivity([], new Date("2027-04-25T12:00:00Z"), "ru");
  expect(months).toEqual([
    { day: 6, name: "Февраль" },
    { day: 34, name: "Март" },
    { day: 65, name: "Апрель" },
  ]);
});
