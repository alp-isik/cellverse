// What happens on Karl Johans gate, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/karljohan/fine/sprites.json";
import { makeLife } from "../src/painted/views/karljohan/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 1, step: 5, season: { at: 1 }, ...options });

describe("Karl Johans gate", () => {
  it("flies the flag of the hotel by day, and takes it down at night", () => {
    expect(getNames(watch({ clock: 14 })).has("flag")).toBe(true);
    expect(getNames(watch({ clock: 23 })).has("flag")).toBe(false);
  });

  it("has dry stones on a clear night, and wet ones in the rain", () => {
    const getWet = (options) => watch({ clock: 23, ...options }).values.uWet;
    // From here on puddles stand on the stones.
    const PUDDLES = 0.2;
    expect(getWet()).toBeLessThan(PUDDLES);
    expect(getWet({ weather: { rain: 0.8 } })).toBeGreaterThan(PUDDLES);
  });

  it("has light in the shops in the evening, and little after 1", () => {
    const getShops = (clock) => watch({ clock }).values.uLitSorts[2];
    expect(getShops(20)).toBe(1);
    expect(getShops(3)).toBeLessThan(0.5);
  });
});
