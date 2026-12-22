// One painted view, put together: its land, the light of the hour, the weather and the life in it. It knows no lake and
// no park, and no clock of the app: all that is special comes from the view (views/lake/view.js), and all that changes
// from the state that draw gets.

import { getHour, makeColors } from "./colors.js";
import { makeClouds } from "./clouds.js";
import { getShifts } from "./depth.js";
import { makeField } from "./field.js";
import { makeFlatScreen } from "./flat-screen.js";
import { makeGrid } from "./grid.js";
import { makeLand } from "./land.js";
import { getLamps, getPaths } from "./lights.js";
import { clamp, mix, toRgb } from "./math.js";
import { createScreen } from "./screen.js";
import { getSeason } from "./season.js";
import { getShadowLight } from "./shadows.js";
import { getWindLine } from "./wind.js";
import { CRITTER_COLORS } from "../life/critters.js";
import { makeFigures } from "../life/figures.js";
import { makeLife } from "../life/life.js";

const DAY_SECONDS = 24 * 3600;
const MOON_RADIUS = 11.5;
const SUN_RADIUS = 13;
// A low sun looks bigger.
const LOW_SUN_RADIUS = 8;
// A new season is prepared in pieces of this many ms, so the page never stops for it. Then it comes over the picture
// pixel by pixel in CHANGE_SECONDS.
const DRESS_MS = 8;
const CHANGE_SECONDS = 3.2;
// While the day runs fast, the light changes in every frame. New colors and new shadows take a few ms, so they come at
// most this often, and not in the same frame.
const COLORS_EVERY_MS = 60;
const SHADOWS_EVERY_MS = 130;

const toLight = (color) => color.map((value) => value / 255);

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
  const screen = isFlat ? makeFlatScreen(canvas, grid) : await createScreen(canvas, grid);
  const field = makeField(grid, view.ground.edge);
  const clouds = makeClouds(pieces, grid, view.water.top);
  const land = await makeLand(view, pieces, layers, grid);
  const life = makeLife(view, { field, land, pieces, figures, layers, unit });

  screen.setPlaces({
    uHorizon: view.water.top,
    uWaterTop: view.water.top * unit,
    uWaterBottom: view.water.bottom * unit,
    uWaterSpare: land.water.spare,
    uWaterWidth: land.water.width,
  });

  // What the last frame was made for. A part is only made again when something in it changes.
  const last = {
    season: "",
    place: "",
    look: "",
    shifts: "",
    shadows: "",
    colorsMs: 0,
    shadowsMs: 0,
  };
  let season = null;
  let hour = null;
  // A season that is on its way: { season, dressing }, dressing is what is left to do (see dress in land.js).
  let coming = null;
  // The seconds since the new season began to come over the old picture.
  let changeSeconds = CHANGE_SECONDS;

  // Another season, or another place, starts a change. Gives true while the new one is not ready yet: then the old
  // picture stays.
  function prepareSeason({ stage, placeKey, isAtOnce }) {
    const seasonKey = JSON.stringify(stage);
    if (seasonKey === last.season && placeKey === last.place) {
      return dressOn();
    }
    const isFirst = season === null;
    const next = getSeason(stage);
    const dressing = seasonKey === last.season && coming === null ? [].values() : land.dress(next);
    coming = { season: next, dressing };
    Object.assign(last, { season: seasonKey, place: placeKey });
    if (isFirst || isAtOnce) {
      dressOn(Infinity);
      changeSeconds = CHANGE_SECONDS;
      return false;
    }
    return dressOn();
  }

  function dressOn(budget = DRESS_MS) {
    if (coming === null) {
      return false;
    }
    const start = performance.now();
    while (!coming.dressing.next().done) {
      if (performance.now() - start > budget) {
        return true;
      }
    }
    if (season !== null) {
      screen.keepPicture();
    }
    season = coming.season;
    coming = null;
    changeSeconds = 0;
    screen.setNumbers("uWater", land.water.numbers, land.water.width);
    Object.assign(last, { shifts: "", shadows: "", look: "" });
    return false;
  }

  // The colors: twice a minute, or when somebody moves the hour. Gives true when they are new.
  function updateColors({ sky, weather }) {
    const look = [
      Math.round(sky.hour * 120),
      Math.round(sky.sunHeight * 20),
      Math.round(weather.cover * 50),
      sky.moonPhase.toFixed(2),
    ].join(" ");
    const isNew = last.look === "";
    if (look === last.look || (!isNew && performance.now() - last.colorsMs < COLORS_EVERY_MS)) {
      return false;
    }
    Object.assign(last, { look, colorsMs: performance.now() });
    hour = getHour(sky, weather.cover);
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
      land.placeNearLand(field, shifts, season);
    }
    return light;
  }

  function getDisc({ light, isSun }) {
    const { top, bottom, lift } = view.sunPath;
    const y = light.y - lift * clamp((light.y - top) / (bottom - top));
    return [light.x, y, isSun ? SUN_RADIUS + LOW_SUN_RADIUS * hour.lowSun : MOON_RADIUS];
  }

  // How much mist lies over the land: most of it in the morning, and less in the wind.
  function getMistAmount({ sky, weather }) {
    const isMorning = sky.hour < sky.sunTimes.solarNoon;
    const morning = isMorning ? clamp(1.25 - Math.abs(sky.sunHeight - 6) / 16) : 0;
    const calm = 1 - 0.6 * Math.min(1, weather.wind * 0.5);
    return (0.05 + 1.05 * morning + 0.4 * hour.night + 0.22 * hour.lowSun) * calm;
  }

  // The city on the far shore: a picture of 1 pixel for a unit, or null.
  function updateCity({ city }, shifts) {
    screen.setCity(city?.picture ?? null, city?.version ?? 0);
    return {
      uCityShift: shifts.farShore / unit,
      uCityHaze: [
        ...toLight(hour.haze),
        city ? city.haze + 0.12 * hour.lowSun + 0.16 * hour.night : 0,
      ],
    };
  }

  // Draws one frame. state:
  // - sky: { hour, sunTimes, moonPhase, isSun, sunHeight, colors, light: { x, y } }, the light in units.
  // - stage: the time of the year (see getSeason in season.js). placeKey: which place it is. isAtOnce: true for no
  //   slow change to a new one.
  // - weather: { cover, clouds, rain, snow, hail, fog, wind, isStormy }, see weather.js.
  // - time: the world clock in seconds: all motion runs on it. cloudTravel: how far the wind has carried the clouds.
  //   realSeconds: how long the last frame was.
  // - aurora: how strong the northern lights are. strike: the lightning, { x, seed, fade, flash }, or null.
  // - city: { picture, version, haze }, or null.
  // - look: where the camera looks, from -1 (left) to 1. cut: the part of the picture that shows, in its pixels.
  function draw(state) {
    const { sky, weather, cut, strike } = state;
    if (prepareSeason(state)) {
      screen.show(cut);
      return null;
    }
    changeSeconds = Math.min(CHANGE_SECONDS, changeSeconds + state.realSeconds);
    // Seconds of a day: small numbers, so the graphics card counts them right.
    const day = Math.floor(state.time / DAY_SECONDS);
    const time = state.time - day * DAY_SECONDS;
    const shifts = getShifts(state.look, unit, view);
    const isBusy = updateColors(state);
    const light = updateLand(state, shifts, isBusy);
    colors.cycle(hour, time);
    screen.setTable(colors.table, colors.cycled.from, colors.cycled.to);
    if (clouds.draw(state.cloudTravel, { lowSun: hour.lowSun, amount: weather.clouds }, shifts)) {
      screen.setNumbers("uClouds", clouds.field, grid.stride);
    }
    field.begin();
    const { rings, events, actors } = life.draw({
      time: state.time,
      clock: sky.hour,
      hour,
      season,
      weather,
      light,
      shifts,
    });
    screen.setNear(field.now, field.takeBoxes());

    const moonLight = (1 - Math.cos(sky.moonPhase * 2 * Math.PI)) / 2;
    const moonless = 1 - Math.sqrt(moonLight);
    screen.setValues({
      uTime: time,
      uWind: getWindLine(state.time, weather.wind),
      uWaterShift: [shifts.getRow(view.water.top), shifts.getRow(view.water.bottom)],
      uBands: hour.bands.map(toLight),
      uGlow: toLight(hour.glow),
      uSun: toLight(mix(hour.sun, [255, 226, 130], hour.lowSun * 0.4)),
      uDisc: getDisc(sky),
      uPower: (sky.isSun ? 1 : 0.42 * hour.lightStrength) * (1 - Math.min(1, weather.cover * 1.1)),
      uIsSun: sky.isSun,
      uLowSun: hour.lowSun,
      uBeams: hour.beams,
      uNight: hour.night,
      uCover: weather.cover,
      uDark: sky.isSun ? 0 : hour.night * moonless * (1 - weather.cover),
      uMoonPhase: sky.moonPhase,
      uAurora: state.aurora,
      uBolt: strike === null ? [0, 0, 0] : [strike.x, strike.seed, strike.fade],
      uFlash: strike === null ? 0 : strike.flash,
      uMist: toLight(hour.mist),
      uMistAmount: getMistAmount(state),
      uMistRows: view.mistRows,
      uFog: weather.fog,
      uRain: weather.rain,
      uSnow: weather.snow,
      uHail: weather.hail,
      uLamp: hour.lamp,
      ...getLamps(view.lamps, shifts, unit),
      ...getPaths(view, sky, hour, shifts, unit),
      uPathColor: toLight(hour.light),
      uUnder: toLight(hour.water[2]),
      uRing: rings.filter(([, , age]) => age >= 0),
      ...updateCity(state, shifts),
      uChange: changeSeconds / CHANGE_SECONDS,
    });
    screen.draw(cut);
    return { hour, season, events, actors };
  }

  return { draw, grid, screen };
}
