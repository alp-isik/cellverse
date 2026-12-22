// The clouds drift with the wind, and a change of the wind must not move them at once.

import { afterEach, describe, expect, it } from "vitest";
import { getCloudX } from "../src/background/sky/clouds.js";
import { weather } from "../src/background/weather/weather.js";

const CLOUD = { x: 20, speed: 3 };

afterEach(() => {
  weather.windSpeed = 0;
});

describe("getCloudX", () => {
  it("keeps a cloud in place when the wind gets stronger, and drifts it faster from there", () => {
    // 1000 seconds in a calm wind, then a storm of 40 km/h, which is 2.5 times as strong.
    const xInCalmWind = getCloudX(CLOUD, 1000);
    weather.windSpeed = 40;
    expect(getCloudX(CLOUD, 1000)).toBe(xInCalmWind);
    // 2 seconds of 3 steps a second, 2.5 times as fast.
    expect(getCloudX(CLOUD, 1002)).toBe(xInCalmWind + 15);
  });
});
