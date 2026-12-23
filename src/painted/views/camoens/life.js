// What moves at the end of the Avenue de Camoëns: the tops of the chestnuts, their leaves in autumn, swifts in early summer, and the
// light of the 2 lamps and of the Eiffel Tower. Nobody is there but us. It follows from the clock alone.

import {
  STREET_LIGHT,
  drawCityGlow,
  drawLamps,
  getLights,
  getWet,
} from "../../cities/city-life.js";
import { EIFFEL_LIGHT, getTowerShine, isSparkling } from "../../cities/tower-light.js";
import { clamp, getRandom } from "../../engine/math.js";
import { getDepth } from "../../whole/floor.js";
import { drawLeaves } from "../../whole/leaves.js";
import { drawSwallows } from "../../whole/swallows.js";
import { LAMPS, TOWER_AWAY, TOWER_ROWS } from "./places.js";

// There is no water, only stones that get wet.
export { RIVER as WATER } from "../../whole/shaders/river.js";

const CITY_GLOW = { columns: [250, 350, 450], y: 226, radius: 260 };
const GLOWS = LAMPS.map(({ x, y, away, size }) => ({
  x,
  y,
  far: getDepth(away) - 0.01,
  radius: 34 * size,
}));
// The light of each lamp on the houses, the trees and the stones near it. The list ends with a lamp that has no reach.
const LIGHT_POOLS = [
  ...LAMPS.map(({ x, y, size, away }) => [x, y + 20 * size, 130 * size, getDepth(away)]),
  [0, 0, 0, 0],
];
// Where a leaf lets go: the band of the trees.
const CROWNS = { left: 215, right: 440, top: 206, bottom: 246 };
// Swifts are in Paris from May to the end of July, in months since 1 January.
const SWIFTS = { from: 4, to: 7 };

// The gold in the air around the tower: the row and the radius of each light.
const HALO = [
  [62, 34],
  [112, 46],
  [165, 62],
  [210, 74],
];
const TOWER_FAR = getDepth(TOWER_AWAY);
// The small lamps that sparkle: so many at once, cold white, and each one flashes for so long, in seconds.
const SPARKS = 110;
const CALM_SPARKS = 14;
const SPARK_COLOR = [0.86, 0.93, 1];
const FLASH = [0.25, 0.7];

// Where on the tower a lamp is. along: from 0 (its cabin) to 1 (the tops of the trees). across: from -1 to 1.
function getTowerSpot(along, across) {
  const [first, last] = [TOWER_ROWS[0], TOWER_ROWS.at(-1)];
  const y = first.y + (last.y - first.y) * along;
  const next = Math.max(
    1,
    TOWER_ROWS.findIndex((row) => row.y >= y),
  );
  const [above, under] = [TOWER_ROWS[next - 1], TOWER_ROWS[next]];
  const share = (y - above.y) / (under.y - above.y);
  const [half, inner] = ["half", "inner"].map(
    (name) => above[name] + (under[name] - above[name]) * share,
  );
  return { x: first.x + Math.sign(across) * (inner + (half - inner) * Math.abs(across)), y };
}

export function makeLife({ stage }) {
  // The gold in the air around the tower: rain and light fog carry it farther, and thick fog hides it with the tower.
  function drawHalo(shine, { weather }) {
    const { fog, rain } = weather;
    const alpha = (0.07 + 0.1 * rain + 0.5 * fog) * (1 - fog) * shine;
    for (const [y, radius] of alpha > 0 ? HALO : []) {
      const light = { x: TOWER_ROWS[0].x, y, radius, color: EIFFEL_LIGHT.color };
      stage.addGlow({ ...light, far: TOWER_FAR + 0.02, alpha, star: 0 });
    }
  }

  // The lamps flash one by one, each time at another place. With less motion a few of them shine and stand still.
  function drawSparkle(shine, { time, isCalm, weather }) {
    const seconds = time % 3600;
    for (let i = 0; i < (isCalm ? CALM_SPARKS : SPARKS); i++) {
      const long = FLASH[0] + (FLASH[1] - FLASH[0]) * getRandom(i, 1);
      const turns = isCalm ? 0 : seconds / long + getRandom(i, 2);
      const number = Math.floor(turns);
      const [along, across] = [getRandom(i, number + 3), 2 * getRandom(i, number + 0.5) - 1];
      // Most of them are on the outer edges.
      const spot = getTowerSpot(along, Math.sign(across) * Math.abs(across) ** 0.5);
      const flash = isCalm ? 0.8 : 1 - (turns - number);
      stage.addGlow({
        ...spot,
        radius: 1.5,
        color: SPARK_COLOR,
        far: TOWER_FAR - 0.01,
        alpha: flash * shine * (1 - weather.fog),
        star: 1.4,
      });
    }
  }

  function draw(now) {
    const { time, clock, hour, season, weather, yearMonth } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    const shine = getTowerShine(EIFFEL_LIGHT, { clock, night: hour.night });
    drawHalo(shine, now);
    if (shine > 0 && isSparkling(clock)) {
      drawSparkle(shine, now);
    }
    drawLamps(stage, GLOWS, { alpha: 0.7, star: 0.6, fog: 0.7, rain: 0.25 }, now);
    if (season.leavesFall) {
      drawLeaves(stage, { count: 6, area: CROWNS, far: [getDepth(4), getDepth(4.8)] }, now);
    }
    if (yearMonth >= SWIFTS.from && yearMonth < SWIFTS.to) {
      drawSwallows(stage, { middle: 70, high: 46 }, now);
    }
    return {
      values: {
        // A dry night has dew on the stones, and no puddles.
        uWet: Math.min(getWet(now), 0.13 + 1.4 * weather.rain + 0.3 * weather.fog + weather.snow),
        uFogMirror: 0.9,
        uCalm: 1,
        uLitSorts: getLights(clock, time),
        uStreetLamps: LIGHT_POOLS,
        uStreetColor: STREET_LIGHT.map((value) => 0.9 * value),
        uSteelFar: TOWER_FAR,
        uSteelShine: shine,
        uSteelColor: EIFFEL_LIGHT.color,
        uLampTint: [1.12, 0.98, 0.8],
        uPostColor: [1, 0.86, 0.66],
        uPosts: LAMPS.map(({ x, foot, size }) => [x, foot, clamp(size)]),
      },
      sounds: { isSilentNight: true, leaves: 0.35 },
    };
  }

  return { draw };
}
