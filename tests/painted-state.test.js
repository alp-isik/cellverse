// What a painted view gets from the real world: the weather.

import { describe, expect, it } from "vitest";
import { canWaterFreeze, getPaintedWeather } from "../src/painted/painted-state.js";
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
