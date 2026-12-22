// What moves on Primrose Hill, and when.

import { describe, expect, it } from "vitest";
import { getCityLights, makeLife } from "../src/painted/views/primrose/life.js";
import list from "../src/painted/views/primrose/fine/sprites.json";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 60, step: 3, season: { at: 1 }, ...options });

describe("Primrose Hill", () => {
  it("has green parakeets by day, and none at night or in the rain", () => {
    const hasParakeets = (names) => [...names].some((name) => name.startsWith("parakeet"));
    expect(hasParakeets(getNames(watch({ clock: 16 })))).toBe(true);
    expect(hasParakeets(getNames(watch({ clock: 1 })))).toBe(false);
    expect(hasParakeets(getNames(watch({ clock: 16, weather: { rain: 0.6 } })))).toBe(false);
  });

  it("has planes on their way to Heathrow by day, and none in the middle of the night", () => {
    expect(watch({ clock: 12 }).lines).toBeGreaterThan(0);
    expect(watch({ clock: 2 }).lines).toBe(0);
  });

  it("has the most lights in the city in the evening, and the fewest at 3", () => {
    expect(getCityLights(19)).toBeGreaterThan(getCityLights(23.5));
    expect(getCityLights(23.99)).toBeCloseTo(getCityLights(0), 1);
    for (const hour of [0, 1, 7, 19, 23]) {
      expect(getCityLights(hour)).toBeGreaterThan(getCityLights(3) - 1e-9);
    }
  });

  it("blooms in May, and has red berries in autumn", () => {
    const at = (stage) => watch({ clock: 12, minutes: 1, season: { at: stage } }).values;
    expect(at(0.6).uBlossom).toBeGreaterThan(0.5);
    expect(at(1).uBlossom).toBe(0);
    expect(at(1).uBerries).toBe(0);
    expect(at(2).uBerries).toBe(1);
  });
});
