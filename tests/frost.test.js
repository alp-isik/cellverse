// Frost on the grass of the mild winter: on clear, cold nights, melted by the morning sun.

import { describe, expect, it } from "vitest";
import { getFrostShareAt } from "../src/background/weather/frost.js";
import { WEATHER_LOOKS } from "../src/background/weather/weather.js";

describe("getFrostShareAt", () => {
  it("gives full frost on a clear night, half in the morning, and none at noon", () => {
    expect(getFrostShareAt(23, WEATHER_LOOKS.clear, null)).toBe(1);
    expect(getFrostShareAt(9.5, WEATHER_LOOKS.clear, null)).toBe(0.5);
    expect(getFrostShareAt(12, WEATHER_LOOKS.clear, null)).toBe(0);
  });

  it("gives less frost under a few clouds, and none when it is overcast, rains or snows", () => {
    expect(getFrostShareAt(23, WEATHER_LOOKS.cloudy, null)).toBe(0.5);
    expect(getFrostShareAt(23, WEATHER_LOOKS.overcast, null)).toBe(0);
    expect(getFrostShareAt(23, WEATHER_LOOKS.rain, null)).toBe(0);
    expect(getFrostShareAt(23, WEATHER_LOOKS.snow, null)).toBe(0);
  });

  it("gives no frost when the air is warmer than 3 °C", () => {
    expect(getFrostShareAt(23, WEATHER_LOOKS.clear, 8)).toBe(0);
    expect(getFrostShareAt(23, WEATHER_LOOKS.clear, 1)).toBe(1);
  });
});
