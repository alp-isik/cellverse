// What moves in the view of Oslo from Ekeberg: small boats that come out of the harbour in summer, an island boat behind
// the pier, the lights of the city, and gulls far below us. Nobody is there but us. It follows from the clock alone.

import {
  BOAT_MOMENTS,
  CLOUDS,
  STREET_LIGHT,
  drawBoat,
  drawCityGlow,
  drawSmallBoat,
  getFloodLight,
  getLights,
} from "../../cities/oslo/oslo.js";
import { getNoise, getRandom } from "../../engine/math.js";
import { getMoments, isRoughWeather } from "../../life/moments.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { drawLeaves } from "../../whole/leaves.js";
import { FAR_LAMPS, HORIZON, QUAY_LAMPS, SIGNS, TOWER_LIGHTS, getMeter } from "./places.js";

const getFar = (row) => getDepth(getFloorAway(row, HORIZON));

// Boats come out of Bispevika, behind the pine, and go along the pier to the open fjord at the left, or home again.
const WAYS = [
  { from: { x: 604, row: 216 }, to: { x: -30, row: 256 } },
  { from: { x: 604, row: 226 }, to: { x: -30, row: 271 } },
];

// The island boat goes in behind the pier, or comes out from there.
const ISLAND_BOAT = { row: 190, outside: -24, inside: 96, speed: 4.4 };
const ISLAND_LIGHTS = [{ along: 9, up: 5, radius: 5 }];

// Gulls rest on the edge of the pier. They are small from up here.
const GULL_METER = 11.4;
const PERCHES = [
  { x: 468, y: 192.4 },
  { x: 430, y: 197.6 },
  { x: 360, y: 208.6 },
  { x: 268, y: 222.4 },
].map(({ x, y }) => ({ x, y, far: getFar(y) - 0.006, size: getMeter(y) / GULL_METER }));

// The sky glows over the middle of the city.
const CITY_GLOW = { columns: [90, 290, 480], y: 122, radius: 290 };
const RED = [1, 0.16, 0.1];
const BLUE = [0.25, 0.45, 1];
const NO_LAMP = [0, 0, 0, 0];
const MOST_LAMPS = 24;
const STREET_LAMPS = [
  ...QUAY_LAMPS.map(({ x, y, water, size }) => [x, y + 1.5, 15 * size, getFar(water)]),
  ...FAR_LAMPS.map(({ x, y, foot }) => [x, y + 1, 7, getFar(foot)]),
  ...new Array(MOST_LAMPS).fill(NO_LAMP),
].slice(0, MOST_LAMPS);

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 4,
      perches: PERCHES,
      sky: { left: 60, right: 520, top: 118, bottom: 236, far: getDepth(1.5), size: 0.34 },
    },
  );

  function drawIslandBoat({ seconds, seed }, now) {
    const { row, outside, inside, speed } = ISLAND_BOAT;
    const meter = getMeter(row);
    const pace = speed * meter;
    const way = seconds * pace;
    if (way > inside - outside) {
      return;
    }
    const isLeft = seed % 2 === 0;
    const x = isLeft ? inside - way : outside + way;
    const boat = { x, foot: row, meter, far: getFar(row), isLeft, speed: pace, way };
    const piece = isLeft ? "islandBoatLeft" : "islandBoatRight";
    const look = { piece, painted: isLeft ? 1 : -1, glass: 0.7, lights: ISLAND_LIGHTS };
    drawBoat(stage, { ...boat, ...look }, now);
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
        drawSmallBoat(stage, event, { ways: WAYS, getMeter, horizon: HORIZON }, now);
      }
    }
  }

  function drawLamps({ hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    const spread = 1 + 0.8 * weather.fog + 0.2 * weather.rain;
    for (const { x, y, water, size } of QUAY_LAMPS) {
      const light = { x, y, color: STREET_LIGHT, far: getFar(water) - 0.01, star: 0.7 };
      stage.addGlow({ ...light, radius: 3.6 * size * spread, alpha: 0.85 * hour.lamp });
    }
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
    drawClouds(stage, CLOUDS, now);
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
        uFloodLight: 0.5 * getFloodLight(clock),
        uFloodColor: [0.96, 0.88, 0.76],
        uStreetLamps: STREET_LAMPS,
        uStreetColor: STREET_LIGHT,
        uStreakColor: STREET_LIGHT.map((value) => 0.92 * value),
        uFogMirror: 0.9,
        uCalm: 1,
        uStreaks: [
          ...QUAY_LAMPS.map(({ x, water, size }, i) => [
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
