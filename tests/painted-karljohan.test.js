// What happens on Karl Johans gate, and when.

import { describe, expect, it } from "vitest";
import street from "../tools/painted/lights/karljohan.json";
import list from "../src/painted/views/karljohan/fine/sprites.json";
import { makeLife } from "../src/painted/views/karljohan/life.js";
import { LAMPS } from "../src/painted/views/karljohan/places.js";
import { findWrongLamps } from "./street-lamps.js";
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

  it("has lamps on both pavements that get smaller toward the palace", () => {
    expect(findWrongLamps(street)).toEqual([]);
  });

  it("finds a lamp on the roadway, and one that is too small for its place", () => {
    const lamps = street.lamps.map((lamp, i) => {
      if (i === 1) return { ...lamp, x: 662 };
      if (i === 2) return { ...lamp, x: 880, foot: 719, size: 0.29 };
      return lamp;
    });
    const wrong = findWrongLamps({ ...street, lamps });
    expect(wrong).toContain("The lamp at 662 stands on the roadway.");
    expect(wrong).toContain("The lamp at 880 has the wrong size for its place.");
  });

  it("has a light at each lamp of the painting", () => {
    // The glass hangs on the side of the arm, over the street.
    const sides = LAMPS.map(({ x, foot, size }, i) => {
      const lamp = street.lamps[i];
      expect(foot * 2.4 + 78).toBeCloseTo(lamp.foot);
      expect(size).toBe(lamp.size);
      return Math.sign(x * 2.4 - lamp.x);
    });
    expect(sides).toEqual(street.lamps.map(({ side }) => side));
  });
});
