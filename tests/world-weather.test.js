// Every weather that the service can send, and the picture it gives. The codes: the WMO table in the docs of Open-Meteo
// (https://open-meteo.com/en/docs).
// A test with it.fails is a known fault, see world-almanac.test.js.

import { afterEach, describe, expect, it, vi } from "vitest";
import { getPaintedWeather } from "../src/painted/painted-state.js";
import { drawClouds } from "../src/painted/whole/clouds.js";
import { FALLING_WEATHER } from "../src/painted/engine/shaders.js";
import { getStrike } from "../src/world/weather/thunder.js";
import { getWeatherLook, refreshWeather, weather } from "../src/world/weather/weather.js";
import { getWindSpeed, getWindStrength, isTooStormyToBeOut } from "../src/world/weather/wind.js";

document.body.insertAdjacentHTML(
  "beforeend",
  `<p id="menu-weather" hidden>
    <canvas id="weather-icon"></canvas><span id="menu-weather-text"></span>
  </p>
  <span id="weather-text"></span>`,
);

afterEach(() => {
  vi.unstubAllGlobals();
  Object.assign(weather, { kind: "clear", temperature: null, windSpeed: 0 });
});

// Gets an answer with this code, and gives { look, asked }: the weather of the painted view, and the address that was asked.
async function getPicture(code, { temperature = 8, wind = 10 } = {}) {
  const current = { temperature_2m: temperature, weather_code: code, wind_speed_10m: wind };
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
    [1, "mainly clear", {}],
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

  it.fails.each([
    ["light drizzle is thinner than heavy rain", 51, 65, "rain"],
    ["a slight shower is thinner than a violent one", 80, 82, "rain"],
    ["slight snow is thinner than heavy snow", 71, 75, "snow"],
    ["slight hail is thinner than heavy hail", 96, 99, "hail"],
  ])("KNOWN: %s", async (words, light, heavy, part) => {
    const thin = (await getPicture(light)).look[part];
    const thick = (await getPicture(heavy)).look[part];
    expect(thin).toBeLessThan(thick);
  });

  it.fails("KNOWN: a clear sky has no clouds", async () => {
    const { look } = await getPicture(0);
    const add = vi.fn();
    const list = [{ piece: "cloudLow", x: 100, y: 60, size: 1, speed: 1, from: 0 }];
    drawClouds({ add }, list, { cloudTravel: 0, weather: look });
    expect(add).not.toHaveBeenCalled();
  });

  // On Christmas Eve there are 5 cm of snow or more at Blindern in Oslo in 43 of 100 years (MET Norway, 1991-2020).
  it.fails("KNOWN: asks how much snow lies on the ground", async () => {
    expect((await getPicture(61)).asked).toContain("snow_depth");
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

  it.fails(
    "KNOWN: carries the clouds slower on a day with no wind than in a light breeze",
    async () => {
      await getPicture(1, { wind: 0 });
      const calm = getWindStrength();
      await getPicture(1, { wind: 10 });
      expect(calm).toBeLessThan(getWindStrength());
    },
  );

  it.fails("KNOWN: comes from the side that the weather service says", async () => {
    expect((await getPicture(1)).asked).toContain("wind_direction_10m");
  });

  // The wind of the painted views blows to the right: plants lean, clouds and smoke go there. A drop keeps its column,
  // x = u.x + share * u.y, so with a share over 0 it goes to the left on its way down.
  it.fails("KNOWN: blows the rain and the hail the same way as the leaves", () => {
    const slants = [...FALLING_WEATHER.matchAll(/float x = u\.x \+ u\.y \* (-?[\d.]+)/g)];
    expect(slants).toHaveLength(2);
    for (const [, share] of slants) {
      expect(Number(share)).toBeLessThan(0);
    }
  });

  it.fails("KNOWN: slants the rain and the snow more when it is stronger", () => {
    expect(FALLING_WEATHER).toMatch(/uWind|windAt/);
  });
});

describe("the lightning", () => {
  it.fails("KNOWN: does not strike like a clock", () => {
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
