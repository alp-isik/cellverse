// A view that is one whole painting: it is lit, dressed for the season and brought to life on the graphics card. The
// view says what is special about it (views/<view>/view.js), the state what is now (see draw in engine/scene.js).

import { getHour } from "../engine/colors.js";
import { FADE_SECONDS } from "../engine/graphics.js";
import { HEIGHT, WIDTH } from "../engine/grid.js";
import {
  getCityGlow,
  getCloudValues,
  getMistAmount,
  getSkyValues,
  toLight,
} from "../engine/lights.js";
import { makeShows } from "../resting.js";
import { DAY_SECONDS, clamp } from "../engine/math.js";
import { getPace, makeSpring, stepSpring } from "../engine/spring.js";
import { getCarry, getWind } from "../engine/wind.js";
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

// Where the real sun or moon stands in the picture of a view that looks to a real place on the compass: { middle: the direction of its
// middle column, wide: how much of the horizon it shows }, in degrees. Behind us and high up it is not in the picture.
function getSkyPlace({ middle, wide }, skyRow, height, azimuth) {
  const toRadians = Math.PI / 180;
  const deep = WIDTH / 2 / Math.tan((wide / 2) * toRadians);
  const aside = (((azimuth - middle + 540) % 360) - 180) * toRadians;
  if (Math.cos(aside) < 0.2) {
    return [WIDTH / 2 + 300 * Math.sin(aside), -400];
  }
  const y = skyRow - (deep * Math.tan(height * toRadians)) / Math.cos(aside);
  return [WIDTH / 2 + deep * Math.tan(aside), Math.max(-400, y)];
}

// art: see art.js. Gives { draw(state), grid }, like makeScene in engine/scene.js.
export async function makeWholeScene(view, art, { quality, canvas }) {
  const unit = UNITS[quality];
  const grid = { quality, unit, width: WIDTH * unit, height: HEIGHT * unit };
  const screen = await createWholeScreen(canvas, grid, {
    art,
    artScale: art.painting.width / WIDTH,
    water: view.water,
    // Where the sky ends for the clouds.
    skyRow: view.skyRow ?? view.horizon,
  });
  // The graphics card has its own copy of the pictures now.
  for (const picture of Object.values(art)) {
    picture.close?.();
  }
  const stage = makeStage(art.list.pieces);
  const life = view.makeLife({ stage, art, screen });
  // Where the sky ends and the sun goes down. In a valley that is not the horizon of the floor.
  const skyRow = view.skyRow ?? view.horizon;
  let fadeNumber = null;
  let fade = 1;
  let springs = new Map();

  // Another number asks for a fade from the last picture (see picture-flow.js).
  function updateFade(state) {
    fade = Math.min(1, fade + state.realSeconds / FADE_SECONDS);
    if (state.fadeNumber !== fadeNumber || state.isAtOnce) {
      if (fadeNumber !== null && !state.isAtOnce) {
        screen.keepPicture();
        fade = 0;
      } else {
        fade = 1;
      }
      fadeNumber = state.fadeNumber;
      springs = new Map();
    }
    screen.setFade(fade);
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

  // The sun and the moon, moved from the horizon of the app to the one of the view.
  function getDisc({ light, isSun, sunHeight, sunAzimuth, moonHeight, moonAzimuth }, hour) {
    const radius = isSun ? SUN_RADIUS + LOW_SUN_RADIUS * hour.lowSun : MOON_RADIUS;
    if (view.compass) {
      const [height, azimuth] = isSun ? [sunHeight, sunAzimuth] : [moonHeight, moonAzimuth];
      return [...getSkyPlace(view.compass, skyRow, height, azimuth), radius];
    }
    return [light.x, skyRow + (light.y - APP_HORIZON) * (view.skyScale ?? 1), radius];
  }

  function draw(state) {
    const { sky, weather, season, cut, strike, city } = state;
    const cityPlace = { ...NO_CITY, ...view.city, ...city?.places[view.id] };
    updateFade(state);
    // Seconds of a day: small numbers, so the graphics card counts them right.
    const time = state.time - Math.floor(state.time / DAY_SECONDS) * DAY_SECONDS;
    const hour = getHour(sky, weather.cover);
    const disc = getDisc(sky, hour);
    // Where a view knows the true place of the moon, it gives no light from under the horizon.
    const moonUp = view.compass && !sky.isSun ? clamp((sky.moonHeight + 1) / 4) : 1;
    const skyValues = getSkyValues(state, hour);
    const now = {
      time: state.time,
      clock: state.clock,
      hour,
      season,
      weather,
      hasCoconuts: state.hasCoconuts,
      place: state.place,
      moonPhase: sky.moonPhase,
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
      ...skyValues,
      uPower: skyValues.uPower * moonUp,
      uTime: time,
      uLevel: view.horizon,
      uWaterLevel: view.waterLevel ?? [view.horizon, HEIGHT - view.horizon],
      uHorizon: { integer: skyRow },
      uSkyStretch: view.skyStretch ?? 1,
      uHaze: toLight(hour.haze),
      uTint: toLight(hour.tint),
      uTintAmount: hour.tintAmount,
      uSunColor: toLight(hour.sun),
      uDisc: disc,
      uSide: Math.max(-1, Math.min(1, (disc[0] - WIDTH / 2) / 240)),
      uMoon: hour.moon * moonUp,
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
      isAtOnce: state.isCloudAtOnce || fade === 0,
      isQuick: state.isChanging,
    });
    screen.draw(stage.take(), cut, hasFront);
    return { hour, season, sounds: own.sounds ?? {} };
  }

  return { draw, grid };
}
