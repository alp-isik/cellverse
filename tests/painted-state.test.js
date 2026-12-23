// @vitest-environment jsdom
// What a painted view gets from the real world: the weather.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canWaterFreeze,
  getPaintedState,
  getPaintedWeather,
} from "../src/painted/painted-state.js";
import { lake } from "../src/painted/views/lake/view.js";
import { getMoon } from "../src/world/sky/almanac.js";
import { getPlaceSunTimes } from "../src/world/sky/sun.js";
import { getStrike } from "../src/world/weather/thunder.js";
import { WEATHER_LOOKS } from "../src/world/weather/weather.js";

function getWeather(kind) {
  return getPaintedWeather(WEATHER_LOOKS[kind], WEATHER_LOOKS[kind].wind, false);
}

describe("canWaterFreeze", () => {
  it("lets a lake freeze also in a city by the sea, but not the sea", () => {
    expect(canWaterFreeze({ isFreshWater: true }, "sea")).toBe(true);
    expect(canWaterFreeze({}, "sea")).toBe(false);
    expect(canWaterFreeze({}, "lake")).toBe(true);
  });
});

describe("getPaintedWeather", () => {
  it("keeps the sky blue on a partly cloudy day, with more clouds", () => {
    expect(getWeather("cloudy").cover).toBeLessThan(0.25);
    expect(getWeather("cloudy").clouds).toBe(0.5);
  });

  it("covers the sky in the rain", () => {
    expect(getWeather("rain").cover).toBeCloseTo(0.95);
  });

  it("moves more in a storm than on a calm day, up to a limit", () => {
    expect(getWeather("storm").wind).toBeGreaterThan(3 * getWeather("clear").wind);
    expect(getPaintedWeather(WEATHER_LOOKS.storm, 200, true).wind).toBe(2.3);
  });
});

describe("the flash of the lightning", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    history.replaceState(null, "", "/");
  });

  function getStrikeOfStorm(isLessMotion) {
    vi.stubGlobal("matchMedia", (query) => ({
      matches: isLessMotion && query.includes("prefers-reduced-motion"),
    }));
    history.replaceState(null, "", "/?weather=storm");
    const now = new Date("2026-07-15T12:00Z");
    const sky = { hour: 14, sunTimes: getPlaceSunTimes(now), moon: getMoon(now) };
    // Right after a strike.
    const seconds = getStrike(60).time + 0.05;
    return getPaintedState({ view: lake, season: "summer" }, sky, seconds, true).strike;
  }

  it("lights the whole picture, but not for a visitor who asked for less motion", () => {
    expect(getStrikeOfStorm(false).flash).toBeGreaterThan(0);
    // The bolt itself stays.
    expect(getStrikeOfStorm(true)).toMatchObject({ flash: 0 });
    expect(getStrikeOfStorm(true).fade).toBeGreaterThan(0);
  });
});
