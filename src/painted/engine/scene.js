// One painted view, put together: its land, the light of the hour, the weather and the life in it. It knows no lake and
// no park, and no clock of the app: all that is special comes from the view (views/lake/view.js), and all that changes
// from the state that draw gets.

import { makeBoat } from "./boat.js";
import { getHour, makeColors } from "./colors.js";
import { makeFlatClouds } from "./flat-clouds.js";
import { getShifts } from "./depth.js";
import { makeField } from "./field.js";
import { FADE_SECONDS } from "./graphics.js";
import { makeFlatScreen } from "./flat-screen.js";
import { WIDTH, makeGrid } from "./grid.js";
import { makeLand } from "./land.js";
import {
  getCityGlow,
  getCloudValues,
  getDiscs,
  getLamps,
  getMistAmount,
  getPaths,
  getSkyValues,
  toLight,
} from "./lights.js";
import { DAY_SECONDS, clamp, toRgb } from "./math.js";
import { createScreen } from "./screen.js";
import { getShadowLight } from "./shadows.js";
import { getStarValues } from "./star-sky.js";
import { makeShows } from "../resting.js";
import { CRITTER_COLORS } from "../life/critters.js";
import { makeFigures } from "../life/figures.js";
import { makeLife } from "../life/life.js";

const MOON_RADIUS = 11.5;
// How long the lens is for the clouds, in units.
const LENS = 480;
const SUN_RADIUS = 13;
// A low sun looks bigger.
const LOW_SUN_RADIUS = 8;
// The land gets a new dress in pieces of this many ms, so the page never stops for it. While the season changes, the next
// one follows, and each has a few more white or bare pixels: DRESS_STEPS from none to all.
const DRESS_MS = 8;
const DRESS_STEPS = 60;
// While the day runs fast, the light changes in every frame. New colors and new shadows take a few ms, so they come at
// most this often, and not in the same frame.
const COLORS_EVERY_MS = 60;
const SHADOWS_EVERY_MS = 130;

// The page goes on while it is made. art: { view, sky, figures }, see art.js. isFlat: true
// without a graphics card. Gives { draw(state), grid, screen }.
export async function makeScene(view, art, { quality, canvas, isFlat }) {
  const grid = makeGrid(quality);
  const { unit } = grid;
  const layers = Object.fromEntries(view.groups.map(({ name }, i) => [name, i + 1]));
  const pieces = { ...art.view, ...art.sky };
  const figures = makeFigures(art.figures, unit, view);
  const colors = makeColors({
    groups: view.groups.map((group) => ({ ...group, layer: layers[group.name] })),
    palettes: Object.fromEntries(
      Object.values(art.view).map(({ group, palette }) => [group, palette]),
    ),
    ramps: figures.ramps,
    critters: CRITTER_COLORS.map(toRgb),
  });
  const screen = isFlat
    ? makeFlatScreen(canvas, grid)
    : await createScreen(canvas, grid, view.water.top);
  const field = makeField(grid, view.ground.edge);
  // Without a graphics card the clouds are painted pieces.
  const flatClouds = isFlat ? makeFlatClouds(pieces, grid, view.water.top) : null;
  const land = await makeLand(view, pieces, layers, grid);
  const boat = makeBoat(view, {
    land,
    field,
    screen,
    grid,
    piece: pieces[view.jetty.piece],
    layer: layers.jetty,
  });
  let boatValues = {};
  // It is drawn between the ducks and the people.
  function drawBoat(now) {
    const { rings, values } = boat.draw(now);
    boatValues = values;
    return rings;
  }
  const life = makeLife(view, { field, land, pieces, figures, layers, unit, drawBoat });

  screen.setPlaces({
    uHorizon: view.water.top,
    uWaterTop: view.water.top * unit,
    uWaterBottom: view.water.bottom * unit,
    uWaterSpare: land.water.spare,
    uWaterWidth: land.water.width,
  });

  // What the last frame was made for. A part is only made again when something in it changes.
  const last = {
    dress: "",
    fadeNumber: null,
    look: "",
    shifts: "",
    shadows: "",
    colorsMs: 0,
    shadowsMs: 0,
  };
  let hour = null;
  // The land is put in the dress of a season part by part. While leaves fall or snow comes, one round follows the other.
  // round: { season, parts }, parts is what is left to do (see dress in land.js). worn: the season of the land that shows.
  let round = null;
  let worn = null;
  let fade = 1;

  // What the numbers of the land follow. The colors of the leaves and the grass come from the table.
  const getDressKey = ({ snow, ice, fallen, withered }) =>
    [snow, ice, fallen, withered].map((value) => Math.round(value * DRESS_STEPS)).join(" ");

  // Goes on with the dress of the season. Gives true while a picture that must be new at once is not ready: then the old
  // one stays.
  function updateDress({ season, fadeNumber, isAtOnce }) {
    const isCut = worn === null || isAtOnce;
    const isNewPicture = !isCut && fadeNumber !== last.fadeNumber;
    const key = getDressKey(season);
    if (round === null && key !== last.dress) {
      round = { season, parts: land.dress(season) };
      last.dress = key;
    }
    const isReady = round === null || goOn(isCut ? Infinity : DRESS_MS);
    if (isNewPicture && (!isReady || key !== last.dress)) {
      return true;
    }
    if (isNewPicture) {
      screen.keepPicture();
      fade = 0;
      last.look = "";
    }
    last.fadeNumber = fadeNumber;
    return false;
  }

  // Dresses parts for so many ms. Gives true when the round is done.
  function goOn(budget) {
    const start = performance.now();
    while (!round.parts.next().done) {
      if (performance.now() - start > budget) {
        return false;
      }
    }
    worn = round.season;
    round = null;
    screen.setNumbers("uWater", land.water.numbers, land.water.width);
    Object.assign(last, { shifts: "", shadows: "" });
    return true;
  }

  // The light, and the colors of all numbers in it. Gives true when the colors are new.
  function updateColors({ sky, weather, season }) {
    const { at, fresh, turned, bare, dryGrass } = season;
    const look = [
      Math.round(sky.hour * 120),
      Math.round(sky.sunHeight * 20),
      Math.round(weather.cover * 100),
      sky.colors.lightStrength.toFixed(2),
      ...[at, fresh, turned, bare, dryGrass].map((value) => Math.round(value * 100)),
    ].join(" ");
    if (look === last.look) {
      return false;
    }
    hour = getHour(sky, weather.cover);
    if (last.look !== "" && performance.now() - last.colorsMs < COLORS_EVERY_MS) {
      return false;
    }
    Object.assign(last, { look, colorsMs: performance.now() });
    colors.setColors(hour, season);
    screen.setTable(colors.table);
    return true;
  }

  // The still land: for a moved camera, or when the shadows went on. Gives the light that throws them. isBusy: true
  // when this frame did a lot already.
  function updateLand({ sky }, shifts, isBusy) {
    const light = getShadowLight(sky, unit, view.horizon);
    const shadowPart = [Math.round(light.x / 3), Math.round(Math.log(light.height) * 24)].join(" ");
    const shiftPart = [shifts.front, shifts.farShore, shifts.mountains, shifts.getRow(300)].join();
    const isMoved = shiftPart !== last.shifts;
    const isSoon = isBusy || performance.now() - last.shadowsMs < SHADOWS_EVERY_MS;
    const isNewShadow = shadowPart !== last.shadows && (last.shadows === "" || !isSoon);
    last.shifts = shiftPart;
    if (isNewShadow) {
      Object.assign(last, { shadows: shadowPart, shadowsMs: performance.now() });
      land.updateShadows(light);
    }
    if (isMoved) {
      screen.setNumbers("uFar", land.getFarLand(shifts), grid.stride);
    }
    if (isMoved || isNewShadow) {
      land.placeNearLand(field, shifts, worn);
      boat.update(shifts);
    }
    return light;
  }

  // The mountains stand before the horizon, so a low sun stands higher here.
  function getSkyPlace({ x, y }) {
    const { top, bottom, lift } = view.sunPath;
    return [x, y - lift * clamp((y - top) / (bottom - top))];
  }

  function drawClouds(state, disc, shifts) {
    if (isFlat) {
      const { weather, cloudTravel } = state;
      const look = { lowSun: hour.lowSun, amount: weather.clouds };
      if (flatClouds.draw(cloudTravel, look, shifts)) {
        screen.setNumbers("uClouds", flatClouds.field, grid.stride);
      }
      return;
    }
    const eye = { row: view.horizon, lens: LENS, middle: WIDTH / 2 + shifts.clouds / unit };
    screen.drawClouds(getCloudValues(state, hour, disc, eye), {
      isAtOnce: state.isCloudAtOnce || fade === 0,
      isQuick: state.isChanging,
    });
  }

  // The city on the far shore, or null.
  function updateCity({ city, litWindows }, shifts) {
    screen.setCity(city);
    const { left, foot, width, away, haze } = { ...view.city, ...city?.places[view.id] };
    return {
      uHasCity: city !== null,
      uCityPlace: [left + shifts.farShore / unit, foot, width, away],
      uCityHaze: haze,
      uCityLit: litWindows,
      uCityCame: city?.came ?? 0,
      uCityGlow: getCityGlow({ city, litWindows }, { left, width }, hour),
    };
  }

  // Draws one frame. state:
  // - sky: the hour, the sun, the moon and the colors, see getPaintedSky in painted-state.js.
  // - season: the time of the year as numbers (see getSeason in season.js). clock: the hour for everybody who lives there.
  // - fadeNumber: another number than before asks for a soft fade from the last picture. isAtOnce: true for none.
  // - weather: { cover, clouds, rain, snow, hail, fog, wind, isStormy }, see weather.js.
  // - time: the world clock in seconds: all motion runs on it. windTravel: how far the wind has blown, in seconds of a
  //   normal wind. cloudTravel: the same for the clouds. realSeconds: how long the last frame was.
  // - aurora: how strong the northern lights are. strike: the lightning, { x, seed, fade, flash }, or null.
  // - city: { id, picture, mask }, see painted-city.js, or null. litWindows: how many of its windows are lit.
  // - look: where the camera looks, from -1 (left) to 1. cut: the part of the picture that shows, in its pixels.
  function draw(state) {
    const { sky, weather, season, cut } = state;
    fade = state.isAtOnce ? 1 : Math.min(1, fade + state.realSeconds / FADE_SECONDS);
    if (updateDress(state)) {
      screen.show(cut);
      return null;
    }
    screen.setFade(fade);
    // Seconds of a day: small numbers, so the graphics card counts them right.
    const day = Math.floor(state.time / DAY_SECONDS);
    const time = state.time - day * DAY_SECONDS;
    const shifts = getShifts(state.look, unit, view);
    const isBusy = updateColors(state);
    const light = updateLand(state, shifts, isBusy);
    colors.cycle(hour, time);
    screen.setTable(colors.table, colors.cycled.from, colors.cycled.to);
    const discs = getDiscs(sky, getSkyPlace, {
      sunRadius: SUN_RADIUS + LOW_SUN_RADIUS * hour.lowSun,
      moonRadius: MOON_RADIUS,
    });
    const disc = discs.uDisc;
    drawClouds(state, disc, shifts);
    field.begin();
    const { rings, events, actors } = life.draw({
      time: state.time,
      clock: state.clock,
      hour,
      season,
      weather,
      light,
      shifts,
      shows: makeShows(view.id, state.isEverybodyOut),
    });
    screen.setNear(field.now, field.takeBoxes());

    screen.setValues({
      ...getSkyValues(state, hour),
      ...getStarValues(state, view, { row: view.horizon, pixels: unit }),
      uTime: time,
      uWaterShift: [shifts.getRow(view.water.top), shifts.getRow(view.water.bottom)],
      ...discs,
      uMistAmount: getMistAmount(state, hour),
      uMistRows: view.mistRows,
      ...getLamps(view.lamps, shifts, unit),
      ...getPaths(view, disc, hour, shifts, unit),
      ...boatValues,
      uUnder: toLight(hour.water[2]),
      uRing: rings.filter(([, , age]) => age >= 0),
      ...updateCity(state, shifts),
    });
    screen.draw(cut);
    return { hour, season, events, actors };
  }

  return { draw, grid, screen };
}
