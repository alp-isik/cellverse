// Times and dates look the same for every visitor.
import { expect, test } from "vitest";
import { formatTime, formatUtc } from "../src/screen/clock.js";

const DATE = new Date("2026-12-25T17:09:40.700Z");

test("a clock has 24 hours, also in a country with AM and PM", () => {
  expect(formatTime(DATE, "Europe/Helsinki")).toBe("19:09");
  expect(formatTime(DATE, "Pacific/Honolulu")).toBe("07:09");
  expect(formatTime(new Date("2026-12-25T00:05:00Z"), "UTC")).toBe("00:05");
});

test("a zone that the browser does not know has no clock, and stops nothing", () => {
  expect(formatTime(DATE, "America/Not_Yet_Known")).toBe("");
  expect(formatTime(DATE, "America/Not_Yet_Known")).toBe("");
});

test("the time of the whole Earth has the year first, and its seconds", () => {
  expect(formatUtc(DATE)).toBe("2026-12-25 17:09:40 UTC");
});
