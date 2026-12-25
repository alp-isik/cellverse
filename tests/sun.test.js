// The sun is checked against moments that an almanac gives: the solstices, an equinox and noon in Greenwich.
import { describe, expect, test } from "vitest";
import { getSunHeight, getSunPoint } from "../src/globe/sky/sun.js";
import { getSunWords } from "../src/screen/sun-line.js";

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

  test("stays under the horizon in the far north at midwinter, and up at midsummer", () => {
    const utsjoki = { latitude: 69.9, longitude: 27.0 };
    expect(getSunHeight(new Date("2026-12-21T10:12:00Z"), utsjoki)).toBeLessThan(0);
    expect(getSunHeight(new Date("2026-06-21T22:12:00Z"), utsjoki)).toBeGreaterThan(0);
  });
});

test("the words about the sun say north, south, east and west", () => {
  expect(getSunWords(new Date("2026-12-25T16:33:00Z"))).toBe("Sun overhead at 23.4° S, 68.2° W");
  expect(getSunWords(new Date("2026-06-21T04:00:00Z"))).toMatch(/ 23\.4° N, .* E$/);
});
