// What moves in the court of Zojo-ji: the hanging twigs of the cherries, their petals in April and their leaves in autumn, and the light
// of Tokyo Tower. Nobody is there but us. It follows from the clock alone.

import { drawCityGlow, getLights, getWet } from "../../cities/city-life.js";
import { step } from "../../engine/math.js";
import { getDepth } from "../../whole/floor.js";
import { drawLeaves } from "../../whole/leaves.js";
import { HORIZON, TOWER_AWAY, TOWER_LIGHTS } from "./places.js";

// There is no water, only stones that get wet.
export { RIVER as WATER } from "../../whole/shaders/river.js";

const CITY_GLOW = { columns: [160, 400, 560], y: HORIZON - 20, radius: 300 };
// Where a leaf or a petal lets go of the big cherry.
const CHERRY = { left: 146, right: 200, top: 280, bottom: 336 };
const RED = [1, 0.16, 0.1];
// The steel of the tower in its 2 lights: orange, and silver-white in the hot months.
const ORANGE = [1.5, 1.06, 0.52];
const SILVER = [1.22, 1.2, 1.1];
// Months since 1 January: the light is white from 7 July to the first days of October.
const WHITE_FROM = 6.2;
const WHITE_TO = 9.2;

export const isTowerWhite = (yearMonth) => yearMonth >= WHITE_FROM && yearMonth < WHITE_TO;

// How strong the tower glows, from 0 to 1: its lamps go off at midnight.
export const getTowerLight = (clock) => (clock < 12 ? 1 - step(clock, 0, 0.03) : 1);

// The petals of a cherry, white with a bit of pink.
const PINK = [1.16, 0.97, 1.02];
const PETALS = [
  [1, 0.9, 0.93],
  [0.98, 0.84, 0.88],
];
// The cherries of Tokyo bloom from the last days of March to the middle of April.
const BLOSSOM = { from: 2.65, full: 2.95, last: 3.25, gone: 3.6 };

export function getBlossom(yearMonth) {
  const { from, full, last, gone } = BLOSSOM;
  return step(yearMonth, from, full) * (1 - step(yearMonth, last, gone));
}

export function makeLife({ stage }) {
  // The glow in the air around the steel, and the red lights on the high houses.
  function drawTower({ clock, hour, weather, yearMonth }) {
    if (hour.lamp <= 0) {
      return;
    }
    const color = isTowerWhite(yearMonth) ? SILVER : ORANGE;
    const alpha =
      (0.1 + 0.16 * weather.fog + 0.08 * weather.rain) * hour.lamp * getTowerLight(clock);
    if (alpha > 0) {
      for (const [y, radius] of [
        [110, 46],
        [185, 66],
        [262, 88],
      ]) {
        const light = { x: 368, y, radius, color, far: getDepth(TOWER_AWAY) + 0.02 };
        stage.addGlow({ ...light, alpha, star: 0 });
      }
    }
    for (const { x, y, away } of TOWER_LIGHTS) {
      const light = { x, y, color: RED, far: getDepth(away) - 0.01, star: 1 };
      stage.addGlow({ ...light, radius: 1.8, alpha: 0.85 * hour.lamp });
    }
  }

  function draw(now) {
    const { time, clock, season, weather, yearMonth } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawTower(now);
    const falling = { area: CHERRY, far: [getDepth(2), getDepth(2.6)] };
    if (season.leavesFall) {
      drawLeaves(stage, { ...falling, count: 4 }, now);
    }
    if (yearMonth > BLOSSOM.full && yearMonth < BLOSSOM.gone) {
      drawLeaves(stage, { ...falling, count: 10, colors: PETALS }, now);
    }
    const tower = isTowerWhite(yearMonth) ? SILVER : ORANGE;
    return {
      values: {
        // A dry night has dew on the stones, and no puddles.
        uWet: Math.min(getWet(now), 0.13 + 1.4 * weather.rain + 0.3 * weather.fog + weather.snow),
        uFogMirror: 0.9,
        uCalm: 1,
        uLitSorts: getLights(clock, time),
        uFloodLight: getTowerLight(clock),
        uFloodColor: tower,
        uBlossom: 0.95 * getBlossom(yearMonth),
        uBlossomColor: PINK,
        uBlossomFar: getDepth(2.97),
      },
      sounds: { isSilentNight: true, leaves: 0.25 },
    };
  }

  return { draw };
}
