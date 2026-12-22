// The sky over a place as a scene, like makeScene in engine/scene.js: one program paints it all (shader.js). It has the clouds
// of all views, see engine/cloud-maker.js.

import { makeCityTextures } from "../engine/city-textures.js";
import { CLOUD_PROGRAMS, makeCloudMaker } from "../engine/cloud-maker.js";
import { getHour } from "../engine/colors.js";
import { FADE_SECONDS, makePrograms, makeShower, openCanvas } from "../engine/graphics.js";
import { makeGrid } from "../engine/grid.js";
import {
  getCloudValues,
  getDiscs,
  getMistAmount,
  getSkyValues,
  toLight,
} from "../engine/lights.js";
import { DAY_SECONDS, clamp } from "../engine/math.js";
import { CORNERS, SHOW } from "../engine/shaders.js";
import { LENS, getStarValues, sendStars } from "../engine/star-sky.js";
import { getCityPlace, getTowerLight } from "../views/sky/places.js";
import { HORIZON, SKY_VIEW } from "./shader.js";

const SLOTS = { picture: 0, old: 1 };
const CITY_SLOTS = { picture: 2, mask: 3 };
const WIDTH = 640;
const SUN_RADIUS = 13;
const LOW_SUN_RADIUS = 9;
const MOON_RADIUS = 12.5;
// So far from the middle the sun and the moon stand where the lens has them, between their stars. What is farther to the side is
// drawn closer, so a sunset beside us still shows: it comes EDGE units further at most.
const TRUE_TO = 240;
const EDGE = 76;
// From the smallest place with a light to a city of 10 million people.
const LEAST_PEOPLE = 300;
const MOST_PEOPLE = 1e7;

// How long the lens is for the clouds, in units: here the sky goes higher than in the other views.
const CLOUD_LENS = 330;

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

// Where the sun or the moon stands, [x, y], in the lens of the stars (see toStars in star-sky.js). We look to the south, and from
// south of the equator to the north. height and azimuth are in degrees.
export function getSkyPlace({ height, azimuth }, isSouth) {
  const up = (height * Math.PI) / 180;
  const aside = ((azimuth - (isSouth ? 0 : 180)) * Math.PI) / 180;
  const ahead = 1 + Math.cos(up) * Math.cos(aside);
  const side = (2 * LENS * Math.cos(up) * Math.sin(aside)) / Math.max(ahead, 0.01);
  const more = Math.max(0, Math.abs(side) - TRUE_TO);
  const away = Math.min(Math.abs(side), TRUE_TO) + EDGE * (1 - Math.exp(-more / (3 * EDGE)));
  // Behind us the lens would throw everything far up.
  const high = (2 * LENS * Math.sin(up)) / Math.max(ahead, 1);
  return [WIDTH / 2 + Math.sign(side) * away, HORIZON - high];
}

// art: { sky }, the pieces of shared/sky (see loadPieces in engine/art.js). Gives { draw(state), grid }. state: see draw in
// engine/scene.js, with state.sight for what lies on the horizon (see getSight in painted-state.js).
export async function makeSkyScene(view, art, { quality, canvas }) {
  const grid = makeGrid(quality);
  const { unit } = grid;
  const gl = openCanvas(canvas);
  const [painter, showProgram, cloudPainter, cloudShaper] = await makePrograms(gl, [
    [CORNERS, SKY_VIEW],
    [CORNERS, SHOW],
    ...CLOUD_PROGRAMS,
  ]);
  const frame = gl.createFramebuffer();
  const shower = makeShower(gl, showProgram, { canvas, grid, slots: SLOTS, frame });
  const empty = gl.createVertexArray();
  const clouds = makeCloudMaker(gl, [cloudPainter, cloudShaper], HORIZON);
  const stars = sendStars(gl);
  const setCity = makeCityTextures(gl, CITY_SLOTS);
  gl.useProgram(painter.program);
  gl.uniform2i(painter.at("uSize"), grid.width, grid.height);
  const wholeNumbers = {
    uUnit: unit,
    uHorizon: HORIZON,
    uFine: unit > 1 ? 1 : 0,
    uClouds: clouds.slot,
    uStars: stars,
    uCity: CITY_SLOTS.picture,
    uCityMask: CITY_SLOTS.mask,
  };
  for (const [name, value] of Object.entries(wholeNumbers)) {
    gl.uniform1i(painter.at(name), value);
  }
  let fade = 1;
  let fadeNumber = null;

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

  // The painted skyline, for a city that has one. It is null while its pictures are on their way.
  function getCity({ city, season, litWindows }, { left, width }) {
    setCity(city);
    return {
      uCityPlace: [left, view.city.foot, width, 0],
      uCityHaze: view.city.haze,
      uCityLit: litWindows,
      uCityCame: city?.came ?? 0,
      uCitySeason: [season.turned, season.fallen, season.snow],
    };
  }

  function draw(state) {
    const { sky, weather, season, sight, place, cut } = state;
    updateFade(state);
    const hour = getHour(sky, weather.cover);
    const isSouth = place.latitude < 0;
    const discs = getDiscs(sky, (body) => getSkyPlace(body, isSouth), {
      sunRadius: SUN_RADIUS + LOW_SUN_RADIUS * hour.lowSun,
      moonRadius: MOON_RADIUS,
    });
    const cloudValues = clouds.draw(
      getCloudValues(state, hour, discs.uDisc, {
        row: HORIZON,
        lens: CLOUD_LENS,
        middle: WIDTH / 2,
      }),
      { isAtOnce: state.isCloudAtOnce || fade === 0, isQuick: state.isChanging },
    );
    const seed = getSeed(place);
    const town = getTownSize(sight.people);
    const hasCity = sight.skyline !== null;
    const cityPlace = getCityPlace(sight.skyline);
    const hasWater = (hasCity ? cityPlace.hasWater : undefined) ?? sight.hasWater;
    gl.useProgram(painter.program);
    setValues({
      ...getSkyValues(state, hour),
      // Seconds of a day: small numbers, so the graphics card counts them right.
      uTime: state.time % DAY_SECONDS,
      ...cloudValues,
      ...discs,
      uMistAmount: clamp(getMistAmount(state, hour)),
      ...getStarValues(state, view, { row: HORIZON, pixels: unit }),
      uLand: [sight.hills, sight.trees, season.snow, hasWater ? 1 : 0],
      uDry: season.dry,
      uIce: season.ice,
      uTown: [
        hasCity ? cityPlace.left + cityPlace.width / 2 : 400 + 60 * Math.sin(seed),
        hasCity ? cityPlace.width * 0.45 : 40 + 170 * town,
        town,
        town > 0 ? hour.lamp * (0.35 + 0.65 * hour.night) : 0,
      ],
      uHasCity: hasCity,
      ...getCity(state, cityPlace),
      ...getTowerLight(cityPlace, state.clock),
      // The wind breaks the image in the water.
      uCityMirror:
        hasCity && hasWater ? view.city.mirror * (1 - 0.3 * Math.min(2, weather.wind)) : 0,
      // The light of the town on the clouds is in heavenAt.
      uCityGlow: [0, 1, 0],
      uSeed: seed,
      uPathColor: toLight(hour.light),
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    shower.show(cut);
    // Only the wind sounds there, and small waves far out when there is water.
    const water = { volume: hasWater ? 0.02 + 0.03 * weather.wind : 0, hertz: 420 };
    return { hour, season, sounds: { isSilentNight: true, water } };
  }

  return { draw, grid };
}
