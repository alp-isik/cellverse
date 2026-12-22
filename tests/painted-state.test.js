// What a painted view gets from the real world: which scenes are painted, and the weather.

import { afterEach, describe, expect, it } from "vitest";
import { getPaintedScene } from "../src/painted/painted-scenes.js";
import { getPaintedWeather } from "../src/painted/painted-state.js";
import { WEATHER_LOOKS } from "../src/world/weather/weather.js";

function getWeather(kind) {
  return getPaintedWeather(WEATHER_LOOKS[kind], WEATHER_LOOKS[kind].wind, false);
}

describe("getPaintedScene", () => {
  afterEach(() => history.replaceState(null, "", "/"));

  it("paints the lake park in every season, and no other scene", () => {
    for (const name of ["spring", "summerLake", "autumn", "winter", "mildWinter"]) {
      expect(getPaintedScene(name).view.id).toBe("lake");
    }
    for (const name of ["summer", "bay", "harbour", "desert", null]) {
      expect(getPaintedScene(name)).toBe(null);
    }
  });

  it("shows the drawn scenes with ?painted=off", () => {
    history.replaceState(null, "", "/?painted=off");
    expect(getPaintedScene("winter")).toBe(null);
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
