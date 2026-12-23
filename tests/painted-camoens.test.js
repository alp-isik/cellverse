// What happens at the end of the Avenue de Camoëns, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/camoens/fine/sprites.json";
import { makeLife } from "../src/painted/views/camoens/life.js";
import { getCityPlace, getTowerLight } from "../src/painted/views/sky/places.js";
import { makeStage } from "../src/painted/whole/stage.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife(
    { makeLife, list },
    { minutes: 1, step: 5, season: { at: 1 }, yearMonth: 9.8, ...options },
  );
// Months since 1 January.
const [JUNE, OCTOBER] = [5.5, 9.8];

describe("the Avenue de Camoëns", () => {
  it("lights the Eiffel Tower in gold when it is dark, until 23:45", () => {
    const getShine = (clock, night) => watch({ clock, night, minutes: 0.05 }).values.uSteelShine;
    expect(getShine(21, 1)).toBe(1);
    expect(getShine(23.7, 1)).toBe(1);
    expect(getShine(23.76, 1)).toBe(0);
    expect(getShine(3, 1)).toBe(0);
    // Dark, but it is morning.
    expect(getShine(6.5, 1)).toBe(0);
    expect(getShine(15, 0)).toBe(0);
  });

  it("lets the tower sparkle in the first 5 minutes of each hour, the last time at 23", () => {
    const countGlows = (clock, options) =>
      watch({ clock, night: 1, minutes: 0.05, ...options }).glows;
    const usual = countGlows(21.5);
    [20, 21.07, 22, 23.05].forEach((clock) =>
      expect(countGlows(clock), clock).toBeGreaterThan(usual + 50),
    );
    [20.1, 22.9, 23.5].forEach((clock) => expect(countGlows(clock), clock).toBe(usual));
    const dark = countGlows(3.5);
    [0, 1].forEach((clock) => expect(countGlows(clock), clock).toBe(dark));
    // With less motion it is only a few points.
    const calm = countGlows(21, { isCalm: true }) - usual;
    expect(calm).toBeGreaterThan(0);
    expect(calm).toBeLessThan(20);
  });

  it("keeps the points of the sparkle still for a visitor who wants less motion", () => {
    const getSparks = (seconds) => {
      const glows = [];
      const stage = { ...makeStage(list.pieces), addGlow: (glow) => glows.push(glow) };
      const now = { time: 1.79e9 + seconds, clock: 21, isCalm: true, yearMonth: OCTOBER };
      const weather = { rain: 0, snow: 0, fog: 0, cover: 0 };
      const hour = { night: 1, lamp: 1 };
      makeLife({ stage }).draw({ ...now, hour, weather, season: { leavesFall: false } });
      return glows;
    };
    expect(getSparks(0)).toEqual(getSparks(1.3));
  });

  it("goes dark at the same time as the tower in the skyline of Paris", () => {
    const paris = getCityPlace("paris");
    const getShine = (clock) => getTowerLight(paris, { clock, night: 1 }).uTowerShine;
    [20, 23.7, 23.76, 1, 6.5].forEach((clock) =>
      expect(getShine(clock), clock).toBe(watch({ clock, night: 1 }).values.uSteelShine),
    );
  });

  it("lights its 2 lamps at night, and not by day", () => {
    const night = watch({ clock: 22, yearMonth: OCTOBER });
    const day = watch({ clock: 12, yearMonth: OCTOBER });
    // The lamps and the glow of the city over the horizon.
    expect(night.glows).toBeGreaterThan(day.glows);
    expect(day.glows).toBe(0);
    expect(night.values.uPosts).toHaveLength(2);
  });

  it("has swifts from May to July, and none in the rain or in autumn", () => {
    const getBirds = (options) => [...getNames(watch({ clock: 12, ...options }))].join();
    expect(getBirds({ yearMonth: JUNE })).toMatch(/swallow/);
    expect(getBirds({ yearMonth: JUNE, weather: { rain: 1 } })).toBe("");
    expect(getBirds({ yearMonth: OCTOBER })).toBe("");
  });

  it("lets leaves fall in autumn, and none in summer", () => {
    expect(watch({ clock: 12, yearMonth: OCTOBER, season: { at: 2.6 } }).lines).toBeGreaterThan(0);
    expect(watch({ clock: 12, yearMonth: JUNE }).lines).toBe(0);
  });
});
