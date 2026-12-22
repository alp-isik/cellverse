// What happens in Damstredet, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/damstredet/fine/sprites.json";
import { makeLife } from "../src/painted/views/damstredet/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 1, step: 5, season: { at: 1 }, ...options });
const hasSmoke = (options) => getNames(watch(options)).has("cloudSoft");

describe("Damstredet", () => {
  it("has smoke over the chimneys on a cold day, and not in the summer or while people sleep", () => {
    expect(hasSmoke({ clock: 18, season: { at: 3, isWarm: false } })).toBe(true);
    expect(hasSmoke({ clock: 3, season: { at: 3, isWarm: false } })).toBe(false);
    expect(hasSmoke({ clock: 18, season: { at: 1, isWarm: true } })).toBe(false);
  });

  it("has more light in its homes in the evening than after midnight", () => {
    const getHomes = (clock) => watch({ clock }).values.uLitSorts[0];
    expect(getHomes(20)).toBeGreaterThan(0.5);
    expect(getHomes(3)).toBeLessThan(0.1);
  });
});
