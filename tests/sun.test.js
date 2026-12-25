// The sun is checked against moments that an almanac gives: the solstices, an equinox and noon in Greenwich.
import { describe, expect, test } from "vitest";
import { getSunPoint } from "../src/globe/sun.js";
import { toSpherePoint } from "../src/globe/sphere.js";

describe("the sun", () => {
  test("stands over the tropics at the solstices, and over the equator at an equinox", () => {
    expect(getSunPoint(new Date("2026-12-21T20:50:00Z")).latitude).toBeCloseTo(-23.44, 1);
    expect(getSunPoint(new Date("2026-06-21T08:25:00Z")).latitude).toBeCloseTo(23.44, 1);
    expect(getSunPoint(new Date("2026-03-20T14:46:00Z")).latitude).toBeCloseTo(0, 1);
  });

  test("stands over Greenwich around noon, and over the date line around midnight", () => {
    // On 25 December the sun is right on time: noon by the sun is 12:00 give or take a minute.
    expect(Math.abs(getSunPoint(new Date("2026-12-25T12:00:00Z")).longitude)).toBeLessThan(0.5);
    expect(Math.abs(getSunPoint(new Date("2026-12-25T00:00:00Z")).longitude)).toBeGreaterThan(
      179.5,
    );
  });
});

test("the north pole is up, and 90° east is on the right", () => {
  const round = (point) => point.map((value) => Math.round(value * 1000) / 1000 + 0);
  expect(round(toSpherePoint(90, 0))).toEqual([0, 1, 0]);
  expect(round(toSpherePoint(0, 90))).toEqual([1, 0, 0]);
  expect(round(toSpherePoint(0, 0))).toEqual([0, 0, 1]);
});
