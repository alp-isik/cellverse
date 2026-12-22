// The lights of a frame for the screen: the lamps, and what shines on the water.

import { clamp, mix, scale } from "./math.js";
import { getWindLine } from "./wind.js";

const QUIET = [0, 0, 0, 0];
const NO_BOLT = [0, 0, 0];

// A color from 0 to 1, as the shaders have it.
export const toLight = (color) => color.map((value) => value / 255);

// The sky and the weather of a frame, by their names in the shaders of both engines. state: see draw in scene.js.
export function getSkyValues({ sky, weather, strike, time, aurora, cloudTravel }, hour) {
  const moonLight = (1 - Math.cos(sky.moonPhase * 2 * Math.PI)) / 2;
  return {
    uWind: getWindLine(time, weather.wind),
    uBands: hour.bands.map(toLight),
    uGlow: toLight(hour.glow),
    uSun: toLight(mix(hour.sun, [255, 226, 130], hour.lowSun * 0.4)),
    uPower: (sky.isSun ? 1 : 0.42 * hour.lightStrength) * (1 - Math.min(1, weather.cover * 1.1)),
    uIsSun: sky.isSun,
    uLowSun: hour.lowSun,
    uBeams: hour.beams,
    uNight: hour.night,
    uCover: weather.cover,
    uDark: sky.isSun ? 0 : hour.night * (1 - Math.sqrt(moonLight)) * (1 - weather.cover),
    uMoonPhase: sky.moonPhase,
    uAurora: aurora,
    uBolt: strike === null ? NO_BOLT : [strike.x, strike.seed, strike.fade],
    uFlash: strike === null ? 0 : strike.flash,
    uMist: toLight(hour.mist),
    uFog: weather.fog,
    uFogRise: weather.fog,
    uRain: weather.rain,
    uSnow: weather.snow,
    uHail: weather.hail,
    uLamp: hour.lamp,
    uPathColor: toLight(hour.light),
    ...getDeck(weather, cloudTravel, hour),
  };
}

// The deck of clouds comes with the first grey. A few white clouds in a blue sky have none.
const DECK_FROM = 0.2;
const DECK_FULL = 0.93;

// How much of the sky the deck closes, from 0 to 1.
export function getDeckShare(cover) {
  return clamp((cover - DECK_FROM) / (DECK_FULL - DECK_FROM));
}

function getDeck({ cover, rain }, cloudTravel, { bands, night, cloud }) {
  const light = scale(mix(mix(bands[6], bands[7], 0.5), cloud.light, 0.5 * (1 - night)), 1.07);
  const dark = scale(mix(bands[1], cloud.shade, 0.35), 0.66, 0.71, 0.79);
  // The more it rains, the thicker the clouds.
  const thick = 1 - 0.26 * rain;
  return {
    // Its drift starts again after a long way, where nobody sees the seam in a day.
    uDeck: [getDeckShare(cover), cloudTravel % 20000],
    uDeckLight: toLight(scale(light, thick)),
    uDeckDark: toLight(scale(dark, thick)),
  };
}

// view.lamps as lists for shaders.js. The far ones go with the far shore, the near ones with the ground at their foot.
export function getLamps(lamps, shifts, unit) {
  const move = ([x, y, width, height], isFar) => [
    x + (isFar ? shifts.farShore : shifts.getRow(y)) / unit,
    y,
    width,
    height,
  ];
  return {
    uHalo: lamps.map(({ halo, isFar }) => move(halo, isFar)),
    uPool: lamps.map(({ pool, isFar }) => move(pool, isFar)),
    uLampPower: lamps.map(({ power, isFar }) => [...power, isFar ? 1 : 0]),
  };
}

// The light on the water: of the sun or the moon, and of the lamps.
export function getPaths(view, sky, hour, shifts, unit) {
  const paths = [];
  const looks = [];
  if (hour.lightStrength > 0.05) {
    const size = 0.5 + 0.5 * hour.lightStrength;
    paths.push([sky.light.x, 0, (7 + 7 * hour.lowSun) * size, (40 + 26 * hour.lowSun) * size]);
    looks.push([0.95 * Math.min(1, hour.lightStrength * 1.6), 1]);
  }
  if (hour.lamp > 0.05) {
    for (const { x, top, far, near, fill, isFar } of view.lampPaths) {
      paths.push([
        x + (isFar ? shifts.farShore : shifts.getRow(view.water.top + top)) / unit,
        top,
        far,
        near,
      ]);
      looks.push([fill, 0]);
    }
  }
  while (paths.length < 4) {
    paths.push(QUIET);
    looks.push([0, 0]);
  }
  return { uPath: paths, uPathLook: looks };
}

// How much mist lies over the land: most of it in the morning, and less in the wind.
export function getMistAmount({ sky, weather }, hour) {
  const isMorning = sky.hour < sky.sunTimes.solarNoon;
  const morning = isMorning ? clamp(1.25 - Math.abs(sky.sunHeight - 6) / 16) : 0;
  const calm = 1 - 0.6 * Math.min(1, weather.wind * 0.5);
  return (0.05 + 1.05 * morning + 0.4 * hour.night + 0.22 * hour.lowSun) * calm;
}
