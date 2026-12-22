// A view that is one whole painting: it is lit, dressed for the season and brought to life on the graphics card. The
// view says what is special about it (views/<view>/view.js), the state what is now (see draw in engine/scene.js).

import { getHour } from "../engine/colors.js";
import { HEIGHT, WIDTH } from "../engine/grid.js";
import { getMistAmount, getSkyValues, toLight } from "../engine/lights.js";
import { makeShows } from "../resting.js";
import { DAY_SECONDS, clamp } from "../engine/math.js";
import { getSeason } from "../engine/season.js";
import { getCarry, getWind } from "../engine/wind.js";
import { getDepth } from "./floor.js";
import { getLighthouse } from "./lighthouse.js";
import { createWholeScreen } from "./screen.js";
import { makeStage } from "./stage.js";

const CHANGE_SECONDS = 3.2;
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

// How many pixels make a unit. "fine" shows the painting pixel for pixel.
const UNITS = { fine: 2.4, pixel: 1 };

// Where a big city stands: the middle of the skyline, the row of its foot, its size (1 fills the picture from side to side)
// and its depth. By default it stands on the horizon.
function getCityPlace({ x = WIDTH / 2, row = 0, scale = 1, away = 45 } = {}) {
  return [x, row, scale, getDepth(away)];
}

// Where the real sun stands in the picture of a view that looks to a real place on the compass: { middle: the direction of its
// middle column, wide: how much of the horizon it shows }, in degrees. Behind us and high up it is not in the picture.
function getSunPlace({ middle, wide }, skyRow, height, azimuth) {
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
  });
  // The graphics card has its own copy of the pictures now.
  for (const picture of Object.values(art)) {
    picture.close?.();
  }
  const stage = makeStage(art.list.pieces);
  const life = view.makeLife({ stage, art, screen });
  // Where the sky ends and the sun goes down. In a valley that is not the horizon of the floor.
  const skyRow = view.skyRow ?? view.horizon;
  let seasonKey = "";
  let changeSeconds = CHANGE_SECONDS;

  // Another season, place or weather comes over the old picture.
  function startChange({ stage: yearStage, placeKey, isAtOnce }) {
    const key = JSON.stringify(yearStage) + placeKey;
    if (key === seasonKey) {
      return;
    }
    if (seasonKey !== "" && !isAtOnce) {
      screen.keepPicture();
      changeSeconds = 0;
    } else {
      changeSeconds = CHANGE_SECONDS;
    }
    seasonKey = key;
  }

  // The sun and the moon, moved from the horizon of the app to the one of the view.
  function getDisc({ light, isSun, sunHeight, sunAzimuth }, hour) {
    if (isSun && view.compass) {
      const radius = SUN_RADIUS + LOW_SUN_RADIUS * hour.lowSun;
      return [...getSunPlace(view.compass, skyRow, sunHeight, sunAzimuth), radius];
    }
    const y = skyRow + (light.y - APP_HORIZON) * (view.skyScale ?? 1);
    return [light.x, y, isSun ? SUN_RADIUS + LOW_SUN_RADIUS * hour.lowSun : MOON_RADIUS];
  }

  function draw(state) {
    const { sky, weather, cut, strike, city } = state;
    startChange(state);
    changeSeconds = Math.min(CHANGE_SECONDS, changeSeconds + state.realSeconds);
    // Seconds of a day: small numbers, so the graphics card counts them right.
    const time = state.time - Math.floor(state.time / DAY_SECONDS) * DAY_SECONDS;
    const hour = getHour(sky, weather.cover);
    const season = getSeason(state.stage);
    const disc = getDisc(sky, hour);
    const now = {
      time: state.time,
      clock: sky.hour,
      hour,
      season,
      weather,
      trees: state.trees,
      place: state.place,
      moonPhase: sky.moonPhase,
      waterKind: state.waterKind,
      openSea: state.openSea,
      aurora: state.aurora,
      yearMonth: state.yearMonth,
      sun: { x: disc[0], y: disc[1], isSun: sky.isSun, height: sky.sunHeight },
      cloudTravel: state.cloudTravel,
      getWind: (x) => getWind(x, state.time, weather.wind),
      getCarry: (x, since) => getCarry(x, since, state.time, weather.wind),
      shows: makeShows(view.id, state.isEverybodyOut),
    };
    const own = life.draw(now);
    const beam = view.lighthouse ? getLighthouse(view, stage, now) : null;
    screen.setCity(city ?? null);
    const lamps = [...view.lamps, ...(own.lamps ?? [])].map((lamp) => [
      lamp.x,
      lamp.y,
      lamp.radius,
      lamp.power,
    ]);
    screen.setValues({
      ...getSkyValues(state, hour),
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
      uMoon: hour.moon,
      uMistAmount: clamp(getMistAmount(state, hour)) * (view.mist ?? 1),
      uHasBanks: view.hasMistBanks ?? false,
      uAir: view.air,
      uCloudShade: view.cloudShade ?? 1,
      uCloudDrift: [state.cloudTravel * SHADOW_SPEED, weather.clouds],
      uCityPlace: getCityPlace(view.city),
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
      uTide: 0,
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
      uCloudDark: toLight(hour.cloud.shade),
      uCloudMiddle: toLight(hour.cloud.middle),
      uCloudLight: toLight(hour.cloud.light),
      uSkyTop: toLight(hour.bands[2]),
      uFresh: season.fresh,
      uTurned: season.turned,
      // The dry season comes like the fall of the leaves: pixel by pixel, and under it lies the bare painting.
      uFallen: Math.max(season.fallen, season.dry),
      uDry: season.dryGrass,
      uSnowed: season.snow,
      uIce: season.ice,
      uAt: season.at,
      uChange: changeSeconds / CHANGE_SECONDS,
      uBeamFloor: beam?.floor ?? [0, 0, 0, 0],
      uBeamLine: beam?.lines ?? [NO_LAMP, NO_LAMP],
      uBeamLook: beam?.looks ?? [
        [1, 1, 0],
        [1, 1, 0],
      ],
      ...own.values,
    });
    const hasFront =
      beam !== null || weather.rain + weather.snow + weather.hail > 0 || strike !== null;
    screen.draw(stage.take(), cut, hasFront);
    return { hour, season, sounds: own.sounds ?? {} };
  }

  return { draw, grid };
}
