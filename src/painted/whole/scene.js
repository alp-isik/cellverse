// A view that is one whole painting: it is lit, dressed for the season and brought to life on the graphics card. The
// view says what is special about it (views/<view>/view.js), the state what is now (see draw in engine/scene.js).

import { getHour } from "../engine/colors.js";
import { FADE_SECONDS } from "../engine/graphics.js";
import { HEIGHT, WIDTH } from "../engine/grid.js";
import {
  getCityGlow,
  getCloudValues,
  getDiscs,
  getMistAmount,
  getSkyValues,
  toLight,
} from "../engine/lights.js";
import { makeShows } from "../resting.js";
import { DAY_SECONDS, clamp } from "../engine/math.js";
import { getPace, makeSpring, stepSpring } from "../engine/spring.js";
import { getStarValues } from "../engine/star-sky.js";
import { getCarry, getWind } from "../engine/wind.js";
import { keepTrying } from "../../core/retry-wait.js";
import { FIRST_SHEET_SCALE, loadFirstPictures, loadLists, loadPictures } from "./art.js";
import { getDepth } from "./floor.js";
import { getLighthouse } from "./lighthouse.js";
import { createWholeScreen } from "./screen.js";
import { makeStage } from "./stage.js";

// What a view works out from the date. After a jump of the date these go to their new value in so many seconds.
const DATE_VALUES = ["uDry", "uBloom", "uBlossom", "uBarren"];
const DATE_SECONDS = 2.6;
const SUN_RADIUS = 13;
const LOW_SUN_RADIUS = 8;
const MOON_RADIUS = 11.5;
// The row where the sun of the app goes down, in units.
const APP_HORIZON = 176;
const NO_COLOR = [0, 0, 0];
const NO_LAMP = [0, 0, 1, 0];
const MOST_LAMPS = 6;

// How fast the shadows of the clouds go over the land, next to the clouds.
const SHADOW_SPEED = 0.012;
// How long the lens is for the clouds, in units. A low strip of sky shows more of them.
const LENS = 480;

// How many pixels make a unit. "fine" shows the painting pixel for pixel.
const UNITS = { fine: 2.4, pixel: 1 };

// Where a far city stands when the view does not say it: nowhere.
const NO_CITY = { left: 0, foot: 0, width: 1, away: 45, haze: 0, mirror: 0 };

// Where the sun or the moon stands in the picture of a view that looks to a real place on the compass: { middle: the direction of its
// middle column, wide: how much of the horizon it shows }, in degrees. Behind us and high up it is not in the picture.
function getPlaceOnCompass({ middle, wide }, skyRow, { height, azimuth }) {
  const toRadians = Math.PI / 180;
  const deep = WIDTH / 2 / Math.tan((wide / 2) * toRadians);
  const aside = (((azimuth - middle + 540) % 360) - 180) * toRadians;
  if (Math.cos(aside) < 0.2) {
    return [WIDTH / 2 + 300 * Math.sin(aside), -400];
  }
  const y = skyRow - (deep * Math.tan(height * toRadians)) / Math.cos(aside);
  return [WIDTH / 2 + deep * Math.tan(aside), Math.max(-400, y)];
}

// The fine art did not come after the first art: it is asked again after 4 seconds, then 8, 16 and so on.
const FIRST_RETRY_SECONDS = 4;

// The pictures of the view. They come after the first art, which shows without them, so a failure only means a longer wait.
async function loadFineArt(view, quality, { firstArt, signal }) {
  const isShown = (await firstArt) !== null;
  return keepTrying(() => loadPictures(view, quality, signal), {
    firstSeconds: FIRST_RETRY_SECONDS,
    canGoOn: () => isShown && !signal.aborted,
  });
}

// Gives { draw(state), grid, isLoaded() }, like makeScene in engine/scene.js. The scene is ready with its first art, a small
// copy. The fine art takes its place softly when it comes: isLoaded says if it is there. signal: stops the loading.
export async function makeWholeScene(view, { quality, canvas, signal }) {
  const unit = UNITS[quality];
  const grid = { quality, unit, width: WIDTH * unit, height: HEIGHT * unit };
  // The fine pictures, from when they come to the frame that shows them.
  let newArt = null;
  const firstArt = loadFirstPictures(view, quality, signal);
  const fineArt = loadFineArt(view, quality, { firstArt, signal });
  // The caller hears of a failure below.
  fineArt.then((pictures) => (newArt = pictures)).catch(() => {});
  const start = async () => {
    const { makeLife, WATER } = await view.loadLife();
    const screen = await createWholeScreen(canvas, grid, {
      water: WATER,
      // Where the sky ends for the clouds.
      skyRow: view.skyRow ?? view.horizon,
      hasPuppets: Boolean(view.hasPuppets || view.hasBirds),
    });
    return { makeLife, screen };
  };
  const [lists, { makeLife, screen }, firstPictures] = await Promise.all([
    loadLists(view, quality, signal),
    start(),
    firstArt,
  ]);
  if (firstPictures === null || newArt !== null) {
    showFineArt(await fineArt);
  } else {
    screen.setArt(firstPictures, { sheetScale: FIRST_SHEET_SCALE });
    canvas.dataset.art = "first";
  }
  const stage = makeStage(lists.list.pieces);
  const life = makeLife({ stage, art: lists, screen });
  // Where the sky ends and the sun goes down. In a valley that is not the horizon of the floor.
  const skyRow = view.skyRow ?? view.horizon;
  let fadeNumber = null;
  let fade = 1;
  let springs = new Map();

  function showFineArt(pictures) {
    screen.setArt(pictures, { sheetScale: 1 });
    canvas.dataset.art = "fine";
    newArt = null;
  }

  // Another number asks for a fade from the last picture (see picture-flow.js). The fine art fades in over the first one. Gives
  // true for another place, whose clouds do not go on from the last ones.
  function updateFade(state) {
    const isOther = state.fadeNumber !== fadeNumber || state.isAtOnce;
    fade = Math.min(1, fade + state.realSeconds / FADE_SECONDS);
    if (isOther) {
      if (fadeNumber !== null && !state.isAtOnce) {
        screen.keepPicture();
        fade = 0;
      } else {
        fade = 1;
      }
      fadeNumber = state.fadeNumber;
      springs = new Map();
    } else if (newArt !== null) {
      screen.keepPicture();
      fade = 0;
    }
    if (newArt !== null) {
      showFineArt(newArt);
    }
    screen.setFade(fade);
    return isOther && fade === 0;
  }

  function easeDateValues(values, seconds) {
    const eased = DATE_VALUES.filter((name) => values?.[name] >= 0).map((name) => {
      if (!springs.has(name)) {
        springs.set(name, makeSpring(values[name]));
      }
      const pace = getPace(DATE_SECONDS);
      return [name, clamp(stepSpring(springs.get(name), values[name], seconds, pace))];
    });
    return Object.fromEntries(eased);
  }

  // Where the sun or the moon stands, moved from the horizon of the app to the one of the view.
  function getSkyPlace(body) {
    if (view.compass) {
      return getPlaceOnCompass(view.compass, skyRow, body);
    }
    return [body.x, skyRow + (body.y - APP_HORIZON) * (view.skyScale ?? 1)];
  }

  function draw(state) {
    const { sky, weather, season, cut, strike, city } = state;
    const cityPlace = { ...NO_CITY, ...view.city, ...city?.places[view.id] };
    const isOtherPlace = updateFade(state);
    // Seconds of a day: small numbers, so the graphics card counts them right.
    const time = state.time - Math.floor(state.time / DAY_SECONDS) * DAY_SECONDS;
    const hour = getHour(sky, weather.cover);
    const discs = getDiscs(sky, getSkyPlace, {
      sunRadius: SUN_RADIUS + LOW_SUN_RADIUS * hour.lowSun,
      moonRadius: MOON_RADIUS,
    });
    const disc = discs.uDisc;
    const now = {
      time: state.time,
      clock: state.clock,
      hour,
      season,
      weather,
      hasCoconuts: state.hasCoconuts,
      place: state.place,
      moonPhase: sky.moon.phase,
      waterKind: state.waterKind,
      openSea: state.openSea,
      aurora: state.aurora,
      yearMonth: state.yearMonth,
      sun: { x: disc[0], y: disc[1], isSun: sky.isSun, height: sky.sunHeight },
      windTravel: state.windTravel,
      cloudTravel: state.cloudTravel,
      windSide: weather.side,
      getWind: (x) => getWind(x, state.time, weather.wind, weather.side),
      getCarry: (x, since) => getCarry(x, since, state.time, weather.wind, weather.side),
      shows: makeShows(view.id, state.isEverybodyOut),
    };
    const own = life.draw(now);
    const beam = view.lighthouse ? getLighthouse(view, stage, now) : null;
    screen.setCity(city);
    const lamps = [...view.lamps, ...(own.lamps ?? [])].map((lamp) => [
      lamp.x,
      lamp.y,
      lamp.radius,
      lamp.power,
    ]);
    screen.setValues({
      ...getSkyValues(state, hour),
      ...getStarValues(state, view, { row: skyRow, pixels: unit }),
      uTime: time,
      uLevel: view.horizon,
      uWaterLevel: view.waterLevel ?? [view.horizon, HEIGHT - view.horizon],
      uHorizon: { integer: skyRow },
      uSkyStretch: view.skyStretch ?? 1,
      uHaze: toLight(hour.haze),
      uTint: toLight(hour.tint),
      uTintAmount: hour.tintAmount,
      uSunColor: toLight(hour.sun),
      ...discs,
      uSide: Math.max(-1, Math.min(1, (disc[0] - WIDTH / 2) / 240)),
      uMoon: hour.moon,
      uMistAmount: clamp(getMistAmount(state, hour)) * (view.mist ?? 1),
      uHasBanks: view.hasMistBanks ?? false,
      uAir: view.air,
      uCloudShade: view.cloudShade ?? 1,
      uCloudDrift: [
        state.carried.across * SHADOW_SPEED,
        state.carried.away * SHADOW_SPEED,
        weather.clouds,
      ],
      uCityGlow: view.cityGlow
        ? getCityGlow({ ...state, city: {} }, view.cityGlow, hour)
        : getCityGlow(state, cityPlace, hour),
      uHasCity: city !== null && view.city !== undefined,
      uCityPlace: [cityPlace.left, cityPlace.foot, cityPlace.width, getDepth(cityPlace.away)],
      uCityHaze: cityPlace.haze,
      uCityMirror: cityPlace.mirror ?? 0,
      uCityLit: state.litWindows,
      uCityCame: city?.came ?? 0,
      uGrassWaves: 0,
      uSandDrift: 0,
      uHeat: 0,
      uBloom: -1,
      uBlossom: 0,
      uBlossomFar: 1,
      uAutumnRed: view.autumnRed ?? 1,
      uHasLooseTwigs: view.hasLooseTwigs ?? false,
      uBerries: 0,
      uBarren: 0,
      uLitWindows: 2,
      uFloodLight: 0,
      uFloodColor: [1.02, 0.74, 0.42],
      uFloodSoft: own.values?.uFloodColor ?? [1.02, 0.74, 0.42],
      uLitSorts: [-1, 0, 0],
      uStreetLamps: [NO_LAMP],
      uStreetColor: NO_COLOR,
      uStreakColor: [1, 0.66, 0.29],
      uLampTint: [1.25, 0.82, 0.44],
      uPostColor: [1, 0.62, 0.24],
      uTide: 0,
      uCalm: 0,
      uMirrorRow: view.mirrorRow ?? view.waterLevel?.[0] ?? view.horizon,
      uGreenShine: 0,
      uMirrorOnWater: false,
      uFogMirror: 0,
      uWisps: [0, 1],
      uRays: [0, 0, 0, 1],
      uShade: [0, 0],
      uAfloat: [0, 0, 0, 0],
      uSwell: 1,
      uWaveTime: time,
      uSand: view.sand ?? NO_COLOR,
      uShallow: view.shallow ?? NO_COLOR,
      uFogReach: view.fogReach ?? 0.75,
      uSkyFog: view.skyFog ?? 0.75,
      uLamps: [...lamps, ...new Array(MOST_LAMPS).fill(NO_LAMP)].slice(0, MOST_LAMPS),
      uSkyTop: toLight(hour.bands[2]),
      uFresh: season.fresh,
      uTurned: season.turned,
      // The dry season comes like the fall of the leaves: pixel by pixel, and under it lies the bare painting.
      uFallen: Math.max(season.fallen, season.dry),
      uDry: season.dryGrass,
      uWinter: season.bare,
      uSnowed: season.snow,
      uIce: season.ice,
      uAt: season.at,
      uBeamFloor: beam?.floor ?? [0, 0, 0, 0],
      uBeamLine: beam?.lines ?? [NO_LAMP, NO_LAMP],
      uBeamLook: beam?.looks ?? [
        [1, 1, 0],
        [1, 1, 0],
      ],
      ...own.values,
      ...easeDateValues(own.values, state.realSeconds),
    });
    const hasFront =
      beam !== null || weather.rain + weather.snow + weather.hail > 0 || strike !== null;
    const lens = LENS / (view.skyStretch ?? 1);
    const eye = { row: skyRow, lens, middle: WIDTH / 2 };
    screen.drawClouds(getCloudValues(state, hour, disc, eye), {
      isAtOnce: state.isCloudAtOnce || isOtherPlace,
      isQuick: state.isChanging,
    });
    screen.draw(stage.take(), cut, hasFront);
    return { hour, season, sounds: own.sounds ?? {} };
  }

  return { draw, grid, isLoaded: () => newArt !== null || canvas.dataset.art === "fine" };
}
