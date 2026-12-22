// What happens in Bjørvika, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/bjorvika/fine/sprites.json";
import { makeLife } from "../src/painted/views/bjorvika/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 60, step: 2, season: { at: 1 }, ...options });

describe("Bjørvika", () => {
  it("has a small boat now and then on a summer day, and none at night or in winter", () => {
    expect(getNames(watch({ clock: 14 })).has("motorboat")).toBe(true);
    expect(getNames(watch({ clock: 1 })).has("motorboat")).toBe(false);
    expect(getNames(watch({ clock: 14, season: { at: 3.6 } })).has("motorboat")).toBe(false);
  });

  it("has one boat at a time, and each leaves over the edge of the picture", () => {
    const { moments } = watch({ clock: 12, minutes: 120, step: 1 });
    const boats = moments.map((moment) => moment.filter(({ piece }) => piece === "motorboat"));
    boats.forEach((now, i) => {
      expect(now.length).toBeLessThan(2);
      const [before] = boats[i - 1] ?? [];
      if (before && now.length === 0) {
        expect(before.x < 0 || before.x > 640, `${before.x}`).toBe(true);
      }
    });
  });

  it("throws the light of the Opera on the water until midnight, and only a third of it late at night", () => {
    // The streaks of the halls are wide, those of the lamps are thin.
    const getHallLight = (clock) =>
      watch({ clock, minutes: 1 })
        .values.uStreaks.filter(([, , width]) => width > 10)
        .reduce((sum, [, , , strength]) => sum + strength, 0);
    expect(getHallLight(21)).toBeGreaterThan(0.5);
    expect(getHallLight(3)).toBeLessThan(0.35 * getHallLight(21));
  });

  it("never asks for more light on the water than the picture can show", () => {
    const MOST = 14;
    expect(watch({ clock: 22, minutes: 1 }).values.uStreaks.length).toBeLessThanOrEqual(MOST);
  });
});
