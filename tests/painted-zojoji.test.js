// What happens in the court of Zojo-ji, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/zojoji/fine/sprites.json";
import {
  getBlossom,
  getTowerLight,
  isTowerWhite,
  makeLife,
} from "../src/painted/views/zojoji/life.js";
import { watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 1, step: 5, season: { at: 1 }, ...options });
// Months since 1 January.
const [APRIL, JANUARY, AUGUST] = [3.1, 0.5, 7.3];

describe("Zojo-ji", () => {
  it("shows Tokyo Tower in orange light in winter, and in white light in the hot months", () => {
    expect(isTowerWhite(JANUARY)).toBe(false);
    expect(isTowerWhite(AUGUST)).toBe(true);
    const getBlueShare = (yearMonth) => {
      const [red, , blue] = watch({ clock: 21, yearMonth }).values.uFloodColor;
      return blue / red;
    };
    expect(getBlueShare(JANUARY)).toBeLessThan(0.5);
    expect(getBlueShare(AUGUST)).toBeGreaterThan(0.85);
  });

  it("turns the light of the tower off at midnight", () => {
    expect(getTowerLight(23.9)).toBe(1);
    expect(getTowerLight(0.1)).toBe(0);
    expect(watch({ clock: 1, yearMonth: JANUARY }).values.uFloodLight).toBe(0);
  });

  it("has cherry blossom in the first days of April, and none in the other months", () => {
    expect(getBlossom(APRIL)).toBe(1);
    [0.5, 2.5, 3.7, 5, 9, 11.5].forEach((month) => expect(getBlossom(month), month).toBe(0));
  });

  it("lets petals fall in April, and no leaves in the summer", () => {
    expect(watch({ clock: 12, yearMonth: APRIL }).lines).toBeGreaterThan(0);
    expect(watch({ clock: 12, yearMonth: AUGUST }).lines).toBe(0);
  });

  it("has light behind more windows in the evening than late at night", () => {
    const getLit = (clock) =>
      watch({ clock, yearMonth: JANUARY }).values.uLitSorts.reduce((sum, share) => sum + share);
    expect(getLit(20)).toBeGreaterThan(2 * getLit(3));
  });
});
