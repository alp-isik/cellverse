// What happens at Blues Point, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/bluespoint/fine/sprites.json";
import { makeLife } from "../src/painted/views/bluespoint/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 1, step: 5, season: { at: 1 }, ...options });

describe("Blues Point", () => {
  it("has one sailing boat at a time, on a dry warm day and never at night", () => {
    const getBoats = ({ moments }) =>
      moments.map((sprites) => sprites.filter(({ piece }) => piece === "sail").length);
    const day = { clock: 11, minutes: 300, step: 20, place: { temperature: 25 } };
    expect(Math.max(...getBoats(watch(day)))).toBe(1);
    expect(Math.max(...getBoats(watch({ ...day, clock: 22 })))).toBe(0);
    expect(Math.max(...getBoats(watch({ ...day, weather: { rain: 1 } })))).toBe(0);
  });

  it("lights the lamps on the road over the bridge only in the dark", () => {
    const getGlows = (clock) => watch({ clock, minutes: 1, step: 60 }).glows;
    expect(getGlows(21)).toBeGreaterThan(30);
    expect(getGlows(12)).toBe(0);
  });

  it("has fireworks in the first minutes of the year, and in no other night", () => {
    // Day 0 of a watched life is 4 October 2024.
    const NEW_YEAR = 89;
    const getGlows = (options) => watch({ clock: 0.05, ...options }).glows;
    const quiet = getGlows({ day: NEW_YEAR + 1 });
    expect(getGlows({ day: NEW_YEAR })).toBeGreaterThan(2 * quiet);
    expect(getGlows({ day: NEW_YEAR, clock: 0.5 })).toBe(quiet);
    expect(getGlows({ day: NEW_YEAR, weather: { isStormy: true } })).toBe(quiet);
  });

  it("has more light on the water in the evening than late at night", () => {
    const getLight = (clock) =>
      watch({ clock }).values.uStreaks.map(([, , , strength]) => strength);
    expect(Math.min(...getLight(20))).toBeGreaterThan(0);
    expect(Math.max(...getLight(3))).toBeLessThan(0.5 * Math.max(...getLight(20)));
    // The water has room for 14 streaks.
    expect(getLight(20).length).toBeLessThanOrEqual(14);
  });

  it("has gulls by day", () => {
    expect([...getNames(watch({ clock: 12 }))].join()).toMatch(/gull/);
  });
});
