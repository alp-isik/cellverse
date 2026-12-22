// What happens at Aker Brygge, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/akerbrygge/fine/sprites.json";
import { makeLife } from "../src/painted/views/akerbrygge/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 60, step: 2, season: { at: 1 }, ...options });

describe("Aker Brygge", () => {
  it("has a small boat now and then on a summer day, and none at night or in winter", () => {
    expect(getNames(watch({ clock: 14 })).has("motorboat")).toBe(true);
    expect(getNames(watch({ clock: 1 })).has("motorboat")).toBe(false);
    expect(getNames(watch({ clock: 14, season: { at: 3.6 } })).has("motorboat")).toBe(false);
  });

  it("lets the boat leave only at the right edge or behind the restaurant boat", () => {
    const { moments } = watch({ clock: 13, step: 1 });
    // The restaurant boat hides the water between these columns.
    const [LEFT, RIGHT] = [320, 419];
    moments.slice(1).forEach((moment, i) => {
      const before = moments[i].find(({ piece }) => piece === "motorboat");
      if (before && !moment.some(({ piece }) => piece === "motorboat")) {
        expect(before.x > 640 || (before.x > LEFT && before.x < RIGHT), `${before.x}`).toBe(true);
      }
    });
  });

  it("has wet planks in the rain, and nearly dry ones on a clear day", () => {
    const getWet = (weather) => watch({ clock: 12, minutes: 1, weather }).values.uWet;
    expect(getWet({ rain: 0.8 })).toBe(1);
    expect(getWet({})).toBeLessThan(0.1);
  });
});
