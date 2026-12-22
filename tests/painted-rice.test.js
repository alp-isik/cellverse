// Who works and lives on the painted rice steps, and when. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/rice/fine/sprites.json";
import { makeLife } from "../src/painted/views/rice/life.js";
import { getNames, watchLife } from "./watch-life.js";

// All that shows in some minutes from an hour on (see watch-life.js).
function watch({ clock = 10, minutes = 10, step = 0.5, dry = 0, isDrying = false, ...more }) {
  const season = { at: 1, dry, isDrying };
  return watchLife({ makeLife, list }, { clock, minutes, step, dusk: 19, season, ...more });
}

describe("the rice steps", () => {
  it("has a woman who sets seedlings in the wet season, not after the harvest", () => {
    expect(getNames(watch({}))).toContain("planterLow");
    expect(getNames(watch({ dry: 1 }))).not.toContain("planterLow");
  });

  it("gives the farmer his rest at noon, and nobody works at night", () => {
    const noon = getNames(watch({ clock: 12.5 }));
    expect(noon).toContain("farmerDrinks");
    expect(noon).toContain("buffaloLies");
    expect(noon).not.toContain("hoeUp");
    const night = getNames(watch({ clock: 23 }));
    for (const name of ["planterLow", "hoeUp", "farmerDrinks", "duckSwims", "egret"]) {
      expect(night).not.toContain(name);
    }
  });

  it("lets the ducks swim in the flooded field, and walk in the dry one", () => {
    expect(getNames(watch({}))).toContain("duckSwims");
    const dry = getNames(watch({ dry: 1 }));
    expect(dry).not.toContain("duckSwims");
    expect(dry).toContain("duck1");
  });

  it("gets ripe only on the way to the dry season", () => {
    expect(watch({ dry: 0.3, isDrying: true, minutes: 0.1 }).values.uDry).toBeGreaterThan(0.7);
    expect(watch({ dry: 0.3, minutes: 0.1 }).values.uDry).toBe(0);
  });

  it("has more mist in the rain and in the morning than on a clear noon", () => {
    const getMist = (now) => watch({ minutes: 0.1, ...now }).values.uWisps[0];
    const noon = getMist({ clock: 13 });
    expect(getMist({ clock: 7 })).toBeGreaterThan(noon);
    expect(getMist({ clock: 13, weather: { rain: 1 } })).toBeGreaterThan(noon);
  });

  it("makes the buffalo walk, and never jump", () => {
    const { moments } = watch({ step: 0.2, minutes: 8 });
    const getBuffalo = (all) => all.find(({ piece }) => piece.startsWith("buffalo"));
    for (let i = 1; i < moments.length; i++) {
      const [before, now] = [moments[i - 1], moments[i]].map(getBuffalo);
      expect(Math.abs(now.x - before.x)).toBeLessThan(3);
    }
  });
});
