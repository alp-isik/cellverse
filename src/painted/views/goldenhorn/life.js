// What moves at the Golden Horn: the water, a small boat now and then in summer, gulls, the light in the windows, and the light of the
// Beyazıt Tower that tells the weather of the next day. Nobody is there but us. It follows from the clock alone.

import { STREET_LIGHT, drawCityGlow, getFloodLight, getLights } from "../../cities/city-life.js";
import { BOAT_MOMENTS, drawBoats } from "../../cities/oslo/boats.js";
import { getDepth, getFloorDepth } from "../../whole/floor.js";
import { GULL_METER, makeGulls } from "../../whole/gulls.js";
import { HALL_STREAKS, HORIZON, PERCHES, SHORE_ROW, TOWER, getMeter } from "./places.js";

export { RIVER as WATER } from "../../whole/shaders/river.js";

const WAYS = [
  { from: { x: -60, row: 284 }, to: { x: 700, row: 280 } },
  { from: { x: -80, row: 298 }, to: { x: 720, row: 294 } },
];
const BOAT_PLACE = { ways: WAYS, getMeter, horizon: HORIZON };
// The other boats of the app are from Norway.
const MOMENTS = BOAT_MOMENTS.filter(({ id }) => id === "motorboat");
const CITY_GLOW = { columns: [120, 320, 520], y: 190, radius: 250 };
// The minarets and the mosque stand in warm light.
const MOSQUE_LIGHT = [1.9, 1.42, 0.78];
// The Beyazıt Tower: blue says clear, green rain, yellow fog and red snow.
const TOWER_COLORS = {
  clear: [0.3, 0.55, 1.7],
  rain: [0.25, 1.35, 0.5],
  fog: [1.5, 1.2, 0.25],
  snow: [1.6, 0.25, 0.22],
};
const TOWER_SIGNS = { rain: "rain", storm: "rain", hail: "rain", fog: "fog", snow: "snow" };

// tomorrow: a key of WEATHER_LOOKS (see world/weather/weather.js), or null when nobody knows it. Then the tower goes by the weather now.
export function getTowerSign(tomorrow, { rain, snow, fog }) {
  if (tomorrow) {
    return TOWER_SIGNS[tomorrow] ?? "clear";
  }
  if (snow > 0) {
    return "snow";
  }
  if (rain > 0) {
    return "rain";
  }
  return fog > 0.3 ? "fog" : "clear";
}

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 4,
      perches: PERCHES.map(({ x, y, foot }) => ({
        x,
        y,
        far: getFloorDepth(foot, HORIZON) - 0.004,
        size: getMeter(foot) / GULL_METER,
      })),
      sky: { left: 60, right: 590, top: 40, bottom: 190, far: getDepth(3.4), size: 0.6 },
    },
  );

  function drawTowerGlow(color, { hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    const alpha = (0.2 + 0.25 * weather.fog + 0.1 * weather.rain) * hour.lamp;
    const far = getDepth(TOWER.away) + 0.02;
    stage.addGlow({ x: TOWER.x, y: TOWER.y, radius: 34, color, far, alpha, star: 0 });
  }

  function draw(now) {
    const { time, clock, weather, tomorrow } = now;
    const lights = getLights(clock, time);
    const towerColor = TOWER_COLORS[getTowerSign(tomorrow, weather)];
    drawCityGlow(stage, CITY_GLOW, now);
    drawTowerGlow(towerColor, now);
    drawBoats(stage, MOMENTS, BOAT_PLACE, now);
    drawGulls(now);
    return {
      values: {
        // The Golden Horn is a wide arm of the sea: it is never a mirror.
        uChop: 0.55,
        uLitSorts: lights,
        uFloodLight: getFloodLight(clock),
        uFloodColor: towerColor,
        uFloodSoft: MOSQUE_LIGHT,
        uStreakColor: STREET_LIGHT.map((value) => 0.92 * value),
        uStreaks: HALL_STREAKS.map((x) => [x, SHORE_ROW, 9, 0.22 * lights[2]]),
      },
      sounds: { isSilentNight: true, leaves: 0.05 },
    };
  }

  return { draw };
}
