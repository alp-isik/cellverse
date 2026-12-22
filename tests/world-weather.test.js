// Every weather that the service can send, and the picture it gives. The codes: the WMO table in the docs of Open-Meteo
// (https://open-meteo.com/en/docs).
// A test with it.fails is a known fault: when it is fixed, the test turns red, and becomes a normal one.

import { afterEach, describe, expect, it, vi } from "vitest";
import { getCloudValues } from "../src/painted/engine/lights.js";
import { getCarry } from "../src/painted/engine/wind.js";
import { getFallSlant, getPaintedWeather } from "../src/painted/painted-state.js";
import { getStrike } from "../src/world/weather/thunder.js";
import { getWeatherLook, refreshWeather, weather } from "../src/world/weather/weather.js";
import {
  getWindSpeed,
  getWindStrength,
  getWindWay,
  isTooStormyToBeOut,
} from "../src/world/weather/wind.js";

document.body.insertAdjacentHTML(
  "beforeend",
  `<p id="menu-weather" hidden>
    <canvas id="weather-icon"></canvas><span id="menu-weather-text"></span>
  </p>
  <span id="weather-text"></span>`,
);

afterEach(() => {
  vi.unstubAllGlobals();
  Object.assign(weather, {
    kind: "clear",
    code: null,
    temperature: null,
    windSpeed: 0,
    windFrom: null,
    clouds: null,
    snowDepth: null,
  });
});

// Gets an answer with this code, and gives { look, asked }: the weather of the painted view, and the address that was asked.
// more: other values of the answer.
async function getPicture(code, { temperature = 8, wind = 10, ...more } = {}) {
  const current = {
    temperature_2m: temperature,
    weather_code: code,
    wind_speed_10m: wind,
    ...more,
  };
  const ask = vi.fn(async () => ({ ok: true, json: async () => ({ current }) }));
  vi.stubGlobal("fetch", ask);
  await refreshWeather();
  const own = getWeatherLook();
  return {
    look: { ...getPaintedWeather(own, getWindSpeed(), isTooStormyToBeOut()), thunder: own.thunder },
    asked: new URL(ask.mock.calls[0][0]).searchParams.get("current"),
  };
}

describe("the weather codes", () => {
  it.each([
    [0, "clear", {}],
    [1, "mainly clear", { clouds: true }],
    [2, "partly cloudy", { clouds: true }],
    [3, "overcast", { clouds: true }],
    [45, "fog", { fog: true, clouds: true }],
    [48, "rime fog", { fog: true, clouds: true }],
    ...[51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].map((code) => [
      code,
      "drizzle, rain or showers",
      { rain: true, clouds: true },
    ]),
    ...[71, 73, 75, 77, 85, 86].map((code) => [code, "snow", { snow: true, clouds: true }]),
    [95, "thunderstorm", { rain: true, thunder: true, clouds: true }],
    [96, "thunderstorm with hail", { rain: true, hail: true, thunder: true, clouds: true }],
    [99, "thunderstorm with heavy hail", { rain: true, hail: true, thunder: true, clouds: true }],
  ])("%i (%s) gives the right kind of picture", async (code, words, wanted) => {
    const { look } = await getPicture(code);
    for (const part of ["rain", "snow", "hail", "fog", "thunder", "clouds"]) {
      expect([part, look[part] > 0]).toEqual([part, wanted[part] === true]);
    }
  });

  it.each([
    ["light drizzle is thinner than heavy rain", 51, 65, "rain"],
    ["a slight shower is thinner than a violent one", 80, 82, "rain"],
    ["slight snow is thinner than heavy snow", 71, 75, "snow"],
    ["slight hail is thinner than heavy hail", 96, 99, "hail"],
  ])("%s", async (words, light, heavy, part) => {
    const thin = (await getPicture(light)).look[part];
    const thick = (await getPicture(heavy)).look[part];
    expect(thin).toBeLessThan(thick);
  });

  it("shows a clear sky with no clouds at all", async () => {
    const { look } = await getPicture(0);
    const sky = { sky: { isSun: true }, weather: look, time: 0, carried: { across: 0, away: 0 } };
    const eye = { row: 176, lens: 480, middle: 320 };
    const { uHeaps, uHigh } = getCloudValues(sky, { lowSun: 0 }, [320, 60, 13], eye);
    expect([uHeaps[0], ...uHigh]).toEqual([0, 0, 0]);
  });

  it("covers the sky before anything falls out of it", async () => {
    for (const code of [51, 61, 71, 80, 96]) {
      expect((await getPicture(code)).look.clouds).toBe(1);
    }
  });

  it("takes the layers of clouds that the service measured, inside the limits of its word", async () => {
    const layers = { cloud_cover_low: 60, cloud_cover_mid: 10, cloud_cover_high: 80 };
    const partly = (await getPicture(2, layers)).look;
    expect(partly.clouds).toBeCloseTo(0.6);
    expect(partly.highClouds).toBeCloseTo(0.8);
    expect((await getPicture(1, layers)).look.clouds).toBeLessThan(0.4);
    // Thin clouds high up do not make a clear sky a cloudy one.
    expect((await getPicture(0, layers)).look.clouds).toBe(0);
  });

  // On Christmas Eve there are 5 cm of snow or more at Blindern in Oslo in 43 of 100 years (MET Norway, 1991-2020).
  it("asks how much snow lies on the ground", async () => {
    expect((await getPicture(61, { snow_depth: 0.05 })).asked).toContain("snow_depth");
    expect(weather.snowDepth).toBe(0.05);
    // Not every answer has it.
    await getPicture(61);
    expect(weather.snowDepth).toBe(null);
  });
});

describe("the wind", () => {
  it("moves more the stronger it is", async () => {
    const winds = [];
    for (const wind of [0, 5, 12, 20, 30, 39]) {
      winds.push((await getPicture(1, { wind })).look.wind);
    }
    expect(winds).toEqual([...winds].sort((a, b) => a - b));
    expect(new Set(winds).size).toBe(winds.length);
  });

  it("carries the clouds slower on a day with no wind than in a light breeze", async () => {
    await getPicture(1, { wind: 0 });
    const calm = getWindStrength();
    await getPicture(1, { wind: 10 });
    expect(calm).toBeLessThan(getWindStrength());
  });

  it("comes from the side that the weather service says", async () => {
    // When we look south (180 degrees), a wind from the west (270 degrees) blows to the left. Looking north, to the right.
    const { asked } = await getPicture(1, { wind_direction_10m: 270 });
    expect(asked).toContain("wind_direction_10m");
    expect(getWindWay(180).across).toBeCloseTo(-1);
    expect(getWindWay(0).across).toBeCloseTo(1);
    // From the south it blows toward somebody who looks to the south.
    await getPicture(1, { wind_direction_10m: 180 });
    expect(getWindWay(180).away).toBeCloseTo(-1);
  });

  it("blows to the right while its direction is not known", async () => {
    await getPicture(1);
    expect(getWindWay(180)).toEqual({ across: 1, away: 0 });
  });

  it("blows the rain the same way as the leaves, and slants it more when it is stronger", () => {
    for (const side of [1, -1]) {
      const [breeze, storm] = [10, 45].map((wind) => getFallSlant(wind, side));
      expect(Math.sign(breeze)).toBe(Math.sign(getCarry(300, 0, 20, 1, side)));
      expect(Math.abs(storm)).toBeGreaterThan(Math.abs(breeze));
    }
    expect(getFallSlant(0, 1)).toBe(0);
  });
});

describe("the lightning", () => {
  it("does not strike like a clock", () => {
    const strikes = [];
    for (let time = 0; time < 300; time += 0.1) {
      const { time: struck, fade } = getStrike(time);
      if (fade > 0 && strikes.at(-1) !== struck) {
        strikes.push(struck);
      }
    }
    const gaps = strikes.slice(1).map((time, i) => Math.round(time - strikes[i]));
    expect(new Set(gaps).size).toBeGreaterThan(3);
  });
});
