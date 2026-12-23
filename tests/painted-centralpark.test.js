// What happens at the Pond in Central Park, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/centralpark/fine/sprites.json";
import { makeLife } from "../src/painted/views/centralpark/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 1, step: 5, season: { at: 1 }, ...options });
// Months since 1 January.
const [JANUARY, JUNE, OCTOBER] = [0.5, 5.5, 9.8];

describe("the Pond in Central Park", () => {
  it("has a pair of mallards by day, and none at night or on the ice", () => {
    const getBirds = (options) => [...getNames(watch({ yearMonth: JUNE, ...options }))].sort();
    expect(getBirds({ clock: 12 })).toEqual(["drake", "duck"]);
    expect(getBirds({ clock: 23 })).toEqual([]);
    expect(getBirds({ clock: 12, yearMonth: JANUARY, season: { at: 3.5, ice: 1 } })).toEqual([]);
  });

  it("lights its 3 lamps at night, and not by day", () => {
    const night = watch({ clock: 22, yearMonth: OCTOBER });
    const day = watch({ clock: 12, yearMonth: OCTOBER });
    expect(night.glows).toBeGreaterThan(day.glows);
    expect(day.glows).toBe(0);
    // The one at the water has its light on it.
    expect(night.values.uStreaks).toHaveLength(1);
  });

  it("has more light in the towers in the evening than late at night", () => {
    const [homes, offices] = watch({ clock: 20, yearMonth: OCTOBER }).values.uLitSorts;
    const [homesLate, officesLate] = watch({ clock: 3, yearMonth: OCTOBER }).values.uLitSorts;
    expect(homesLate).toBeLessThan(homes);
    expect(officesLate).toBeLessThan(offices);
  });

  it("lets leaves fall in autumn, and none in summer", () => {
    expect(watch({ clock: 12, yearMonth: OCTOBER, season: { at: 2.6 } }).lines).toBeGreaterThan(0);
    expect(watch({ clock: 12, yearMonth: JUNE }).lines).toBe(0);
  });
});
