// What moves in the view of Oslo from Ekeberg: one boat at a time in the bay behind Sørenga, the lights of the city, and gulls far below us. Nobody is there but us. It follows from the clock alone.

import {
  BOAT_MOMENTS,
  STREET_LIGHT,
  drawBoat,
  drawCityGlow,
  drawSmallBoat,
  getFloodLight,
  getLights,
} from "../../cities/oslo/oslo.js";
import { getNoise, getRandom } from "../../engine/math.js";
import { getMoments, isRoughWeather } from "../../life/moments.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { drawLeaves } from "../../whole/leaves.js";
import {
  HORIZON,
  MAST,
  PERCHES,
  SIGNS,
  SKI_JUMP,
  STREET_LAMPS,
  TOWER_LIGHTS,
  getMeter,
} from "./places.js";

const getFar = (row) => getDepth(getFloorAway(row, HORIZON));

// Boats go over the bay behind Sørenga: they come from the open fjord at the left and disappear behind the Opera, or come out from
// there.
const WAY = { from: { x: -10, row: 165.6 }, to: { x: 256, row: 165.6 } };
const ISLAND_BOAT = { speed: 4.4, lights: [{ along: 9, up: 5, radius: 7 }] };

// Gulls rest on the edge of the quay. They are small from up here.
const GULL_METER = 11.4;
// The sky glows over the middle of the city.
const CITY_GLOW = { columns: [90, 290, 480], y: 122, radius: 290 };
// The lamps whose light lies on the water.
const AT_WATER = STREET_LAMPS.filter(({ water }) => water !== null);
const RED = [1, 0.16, 0.1];
const SNOW_LIGHT = [0.92, 0.96, 1];
const BLUE = [0.25, 0.45, 1];
const NO_LAMP = [0, 0, 0, 0];
const MOST_LAMPS = 24;
const LIGHT_POOLS = [
  ...STREET_LAMPS.map(({ x, y, foot, size }) => [x, y + 2, 16 * size, getFar(foot)]),
  ...new Array(MOST_LAMPS).fill(NO_LAMP),
].slice(0, MOST_LAMPS);

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 4,
      perches: PERCHES.map(({ x, y }) => ({
        x,
        y,
        far: getFar(y) - 0.006,
        size: getMeter(y) / GULL_METER,
      })),
      sky: { left: 60, right: 520, top: 118, bottom: 236, far: getDepth(1.5), size: 0.34 },
    },
  );

  function drawIslandBoat({ seconds, seed }, now) {
    const { from, to } = WAY;
    const { speed, lights } = ISLAND_BOAT;
    const meter = getMeter(from.row);
    const pace = speed * meter;
    const way = seconds * pace;
    if (way > to.x - from.x) {
      return;
    }
    const isLeft = seed % 2 === 0;
    const x = isLeft ? to.x - way : from.x + way;
    const boat = { x, foot: from.row, meter, far: getFar(from.row), isLeft, speed: pace, way };
    const piece = isLeft ? "islandBoatLeft" : "islandBoatRight";
    drawBoat(stage, { ...boat, piece, painted: isLeft ? 1 : -1, glass: 0.7, lights }, now);
  }

  function drawBoats(now) {
    const { time, clock, season, weather } = now;
    const outside = {
      clock,
      isWarm: season.isWarm,
      isRough: isRoughWeather(weather),
      fog: weather.fog,
    };
    for (const event of getMoments(BOAT_MOMENTS, time, outside)) {
      if (event.id === "islandBoat") {
        drawIslandBoat(event, now);
      } else {
        drawSmallBoat(stage, event, { ways: [WAY], getMeter, horizon: HORIZON }, now);
      }
    }
  }

  function drawLamps({ hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    const spread = 1 + 0.8 * weather.fog + 0.2 * weather.rain;
    for (const { x, y, foot, size } of STREET_LAMPS) {
      const light = { x, y, color: STREET_LIGHT, far: getFar(foot) - 0.01, star: 0.7 };
      stage.addGlow({ ...light, radius: 3.6 * size * spread, alpha: 0.85 * hour.lamp });
    }
    const jump = { ...SKI_JUMP, color: SNOW_LIGHT, far: getDepth(45), star: 0.8 };
    stage.addGlow({ ...jump, radius: 5 * spread, alpha: 0.4 * hour.lamp });
    stage.addGlow({
      ...MAST,
      color: RED,
      far: getDepth(45),
      star: 1,
      radius: 1.8,
      alpha: hour.lamp,
    });
    for (const { x, y } of SIGNS) {
      const light = { x, y, color: BLUE, far: getDepth(7.9), star: 0.6 };
      stage.addGlow({ ...light, radius: 1.9, alpha: 0.75 * hour.lamp });
    }
    // Red lights warn the planes on the 2 highest towers.
    for (const { x, y } of TOWER_LIGHTS) {
      const light = { x, y, color: RED, far: getDepth(7.9), star: 1 };
      stage.addGlow({ ...light, radius: 1.8, alpha: 0.8 * hour.lamp });
    }
  }

  function draw(now) {
    const { time, clock, season } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawBoats(now);
    drawGulls(now);
    drawLamps(now);
    if (season.leavesFall) {
      drawLeaves(
        stage,
        { count: 9, area: { left: 0, right: 560, top: 268, bottom: 350 }, far: [0.18, 0.24] },
        now,
      );
    }
    const flicker = (i) => 0.94 + 0.06 * getNoise(time * 0.7, i);
    return {
      values: {
        uLitSorts: getLights(clock, time),
        uFloodLight: getFloodLight(clock),
        uFloodColor: [1.02, 0.96, 0.66],
        uFloodSoft: [0.8, 0.88, 1],
        uStreetLamps: LIGHT_POOLS,
        uStreetColor: STREET_LIGHT,
        uStreakColor: STREET_LIGHT.map((value) => 0.92 * value),
        uFogMirror: 0.9,
        uCalm: 1,
        uStreaks: [
          ...AT_WATER.map(({ x, water, size }, i) => [
            x,
            water,
            1.3 + 0.9 * size,
            (0.42 + 0.16 * getRandom(i, 3)) * size * flicker(i),
          ]),
        ],
      },
      sounds: { leaves: 0.55 },
    };
  }

  return { draw };
}
