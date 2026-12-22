// The sky over a place as a scene, like makeScene in engine/scene.js: one program paints it all (shader.js). Its clouds are
// the painted ones of the lake park, more of them and at more distances.

import { makeClouds } from "../engine/clouds.js";
import { getCloudColors, getHour } from "../engine/colors.js";
import {
  FADE_SECONDS,
  makePrograms,
  makeShower,
  makeTexture,
  openCanvas,
} from "../engine/graphics.js";
import { makeGrid } from "../engine/grid.js";
import { getMistAmount, getSkyValues, toLight } from "../engine/lights.js";
import { DAY_SECONDS, clamp } from "../engine/math.js";
import { CORNERS, SHOW } from "../engine/shaders.js";
import { HORIZON, SKY_VIEW } from "./shader.js";
import { STAR_MAP, makeStarMap } from "./stars.js";

const SLOTS = { clouds: 0, cloudColors: 1, stars: 2, picture: 3, old: 4 };
const COLORS = 64;
const WIDTH = 640;
const SUN_RADIUS = 13;
const LOW_SUN_RADIUS = 9;
const MOON_RADIUS = 12.5;
// The app's path of the sun ends on row 176 of the drawn world. Here it ends on the horizon, and goes higher.
const APP_HORIZON = 176;
const SKY_SCALE = 1.5;
// From the smallest place with a light to a city of 10 million people.
const LEAST_PEOPLE = 300;
const MOST_PEOPLE = 1e7;

// Where the clouds are, see PLACES in engine/clouds.js. The nearer to the horizon, the smaller and slower.
const CLOUDS = [
  { name: "streakLong", x: 40, bottom: 44, speed: 1, when: "always", isThin: true },
  { name: "streakMiddle", x: 470, bottom: 70, speed: 0.9, when: "always", isThin: true },
  { name: "cloudTower", x: 60, bottom: 176, speed: 0.72, when: "always" },
  { name: "cloudRagged", x: 430, bottom: 126, speed: 0.86, when: "always" },
  { name: "cloudSoft", x: 700, bottom: 208, speed: 0.55, when: "always", size: 0.9 },
  { name: "cloudTiny", x: 330, bottom: 88, speed: 0.92, when: "always" },
  { name: "cloudTower", x: 380, bottom: 262, speed: 0.3, when: "always", size: 0.5 },
  { name: "cloudLow", x: 200, bottom: 240, speed: 0.38, when: "always", size: 0.7 },
  { name: "cloudRagged", x: 620, bottom: 281, speed: 0.2, when: "always", size: 0.34 },
  { name: "cloudSoft", x: 90, bottom: 290, speed: 0.16, when: "always", size: 0.3 },
  { name: "cloudLow", x: 480, bottom: 294, speed: 0.14, when: "always", size: 0.26 },
  { name: "streakLong", x: 180, bottom: 252, speed: 0.4, when: "low" },
  { name: "streakMiddle", x: 520, bottom: 226, speed: 0.5, when: "low" },
  { name: "streakShort", x: 360, bottom: 274, speed: 0.3, when: "low" },
  { name: "streakLong", x: 640, bottom: 150, speed: 0.6, when: "low" },
  { name: "cloudTower", x: 640, bottom: 120, speed: 0.95, when: "more" },
  { name: "cloudRagged", x: 170, bottom: 104, speed: 0.9, when: "more" },
  { name: "cloudSoft", x: 520, bottom: 186, speed: 0.65, when: "more" },
  { name: "cloudTower", x: 260, bottom: 226, speed: 0.5, when: "more", size: 0.75 },
];

// How big a town looks, from 0 (nobody) to 1.
export function getTownSize(people) {
  if (people <= LEAST_PEOPLE) {
    return 0;
  }
  return clamp(Math.log(people / LEAST_PEOPLE) / Math.log(MOST_PEOPLE / LEAST_PEOPLE));
}

// A number from 0 to 1000 for a place: its own hills, trees and houses.
function getSeed({ latitude, longitude }) {
  return Math.abs(Math.sin(latitude * 12.9898 + longitude * 78.233) * 1000) % 1000;
}

// The disc of the sun or the moon: x, y and radius. South of the equator we look to the north, and there the sun comes up
// on the right.
export function getSkyDisc({ light, isSun }, isSouth, lowSun) {
  const x = isSouth ? WIDTH - light.x : light.x;
  const y = HORIZON - 2 + (light.y - APP_HORIZON) * SKY_SCALE;
  return [x, y, isSun ? SUN_RADIUS + LOW_SUN_RADIUS * lowSun : MOON_RADIUS];
}

// art: { sky }, the pieces of shared/sky (see loadPieces in engine/art.js). Gives { draw(state), grid }. state: see draw in
// engine/scene.js, with state.sight for what lies on the horizon (see getSight in painted-state.js).
export async function makeSkyScene(view, art, { quality, canvas }) {
  const grid = makeGrid(quality);
  const { unit } = grid;
  const gl = openCanvas(canvas);
  const [painter, showProgram] = await makePrograms(gl, [
    [CORNERS, SKY_VIEW],
    [CORNERS, SHOW],
  ]);
  const frame = gl.createFramebuffer();
  const shower = makeShower(gl, showProgram, { canvas, grid, slots: SLOTS, frame });
  const empty = gl.createVertexArray();
  const clouds = makeClouds(art.sky, grid, HORIZON, CLOUDS);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const cloudTexture = makeTexture(gl, SLOTS.clouds, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16UI, grid.stride, clouds.height);
  const colorTexture = makeTexture(gl, SLOTS.cloudColors, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, COLORS, 1);
  makeTexture(gl, SLOTS.stars, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, STAR_MAP.width, STAR_MAP.height);
  send(STAR_MAP.width, STAR_MAP.height, gl.RGBA, gl.UNSIGNED_BYTE, makeStarMap());
  gl.useProgram(painter.program);
  gl.uniform2i(painter.at("uSize"), grid.width, grid.height);
  const wholeNumbers = {
    uUnit: unit,
    uMargin: grid.margin,
    uHorizon: HORIZON,
    uFine: unit > 1 ? 1 : 0,
    uClouds: SLOTS.clouds,
    uCloudColors: SLOTS.cloudColors,
    uStars: SLOTS.stars,
  };
  for (const [name, value] of Object.entries(wholeNumbers)) {
    gl.uniform1i(painter.at(name), value);
  }
  let fade = 1;
  let fadeNumber = null;

  function send(width, height, format, type, data) {
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, format, type, data);
  }

  // Another number asks for a fade from the last picture (see picture-flow.js).
  function updateFade(state) {
    fade = Math.min(1, fade + state.realSeconds / FADE_SECONDS);
    if (state.isAtOnce || fadeNumber === null) {
      fade = 1;
    } else if (state.fadeNumber !== fadeNumber) {
      shower.keepPicture();
      fade = 0;
    }
    fadeNumber = state.fadeNumber;
    shower.setFade(fade);
  }

  function updateClouds({ cloudTravel, weather }, hour) {
    const look = { lowSun: hour.lowSun, amount: weather.clouds };
    if (clouds.draw(cloudTravel, look, { clouds: 0 })) {
      gl.activeTexture(gl.TEXTURE0 + SLOTS.clouds);
      gl.bindTexture(gl.TEXTURE_2D, cloudTexture);
      send(grid.stride, clouds.height, gl.RED_INTEGER, gl.UNSIGNED_SHORT, clouds.field);
    }
    const colors = new Uint32Array(COLORS);
    getCloudColors(hour).forEach(({ at, color }) => (colors[at] = color));
    gl.activeTexture(gl.TEXTURE0 + SLOTS.cloudColors);
    gl.bindTexture(gl.TEXTURE_2D, colorTexture);
    send(COLORS, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(colors.buffer));
  }

  function setValues(values) {
    for (const [name, value] of Object.entries(values)) {
      const place = painter.at(name);
      if (place === null) {
        continue;
      }
      if (name === "uBands") {
        gl.uniform3fv(place, value.flat());
      } else if (typeof value === "boolean") {
        gl.uniform1i(place, value ? 1 : 0);
      } else if (typeof value === "number") {
        gl.uniform1f(place, value);
      } else if (value instanceof Float32Array) {
        gl.uniform1fv(place, value);
      } else {
        gl[`uniform${value.length}fv`](place, value);
      }
    }
  }

  function draw(state) {
    const { sky, weather, season, sight, place, cut } = state;
    updateFade(state);
    const hour = getHour(sky, weather.cover);
    updateClouds(state, hour);
    const latitude = (place.latitude * Math.PI) / 180;
    const isSouth = place.latitude < 0;
    const seed = getSeed(place);
    const town = getTownSize(sight.people);
    gl.useProgram(painter.program);
    setValues({
      ...getSkyValues(state, hour),
      // Seconds of a day: small numbers, so the graphics card counts them right.
      uTime: state.time % DAY_SECONDS,
      uDisc: getSkyDisc(sky, isSouth, hour.lowSun),
      uMistAmount: clamp(getMistAmount(state, hour)),
      uStand: [Math.sin(latitude), Math.cos(latitude), isSouth ? -1 : 1, sight.starTurn],
      uLand: [sight.hills, sight.trees, season.snow, sight.hasWater ? 1 : 0],
      uTown: [
        400 + 60 * Math.sin(seed),
        40 + 170 * town,
        town,
        town > 0 ? hour.lamp * (0.35 + 0.65 * hour.night) : 0,
      ],
      uSeed: seed,
      uPathColor: toLight(hour.light),
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    shower.show(cut);
    // Only the wind sounds there, and small waves far out when there is water.
    const water = { volume: sight.hasWater ? 0.02 + 0.03 * weather.wind : 0, hertz: 420 };
    return { hour, season, sounds: { isSilentNight: true, water } };
  }

  return { draw, grid };
}
