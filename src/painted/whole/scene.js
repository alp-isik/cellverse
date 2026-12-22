// A view that is one whole painting: it is lit, dressed for the season and brought to life on the graphics card. The
// view says what is special about it (views/<view>/view.js), the state what is now (see draw in engine/scene.js).

import { getHour } from "../engine/colors.js";
import { HEIGHT, WIDTH } from "../engine/grid.js";
import { getMistAmount } from "../engine/lights.js";
import { clamp, mix } from "../engine/math.js";
import { getSeason } from "../engine/season.js";
import { getWind, getWindLine } from "../engine/wind.js";
import { getDepth } from "./floor.js";
import { getLighthouse } from "./lighthouse.js";
import { createWholeScreen } from "./screen.js";
import { makeStage } from "./stage.js";

const DAY_SECONDS = 24 * 3600;
const CHANGE_SECONDS = 3.2;
const SUN_RADIUS = 13;
const LOW_SUN_RADIUS = 8;
const MOON_RADIUS = 11.5;
// The row where the sun of the app goes down, in units.
const APP_HORIZON = 176;
const NO_COLOR = [0, 0, 0];
const NO_LAMP = [0, 0, 1, 0];
const MOST_LAMPS = 6;

// How many pixels make a unit. "fine" shows the painting pixel for pixel.
const UNITS = { fine: 2.4, pixel: 1 };

const toLight = (color) => color.map((value) => value / 255);

// Where a big city stands: the middle of the skyline, the row of its foot, its size (1 fills the picture from side to side)
// and its depth. By default it stands on the horizon.
function getCityPlace({ x = WIDTH / 2, row = 0, scale = 1, away = 45 } = {}) {
  return [x, row, scale, getDepth(away)];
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
  function getDisc({ light, isSun }, hour) {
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
    const moonLight = (1 - Math.cos(sky.moonPhase * 2 * Math.PI)) / 2;
    const now = {
      time: state.time,
      clock: sky.hour,
      hour,
      season,
      weather,
      trees: state.trees,
      place: state.place,
      waterKind: state.waterKind,
      aurora: state.aurora,
      yearMonth: state.yearMonth,
      sun: { x: disc[0], y: disc[1], isSun: sky.isSun, height: sky.sunHeight },
      cloudTravel: state.cloudTravel,
      getWind: (x) => getWind(x, state.time, weather.wind),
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
      uTime: time,
      uWind: getWindLine(state.time, weather.wind),
      uLevel: view.horizon,
      uHorizon: { integer: skyRow },
      uSkyStretch: view.skyStretch ?? 1,
      uBands: hour.bands.map(toLight),

      uHaze: toLight(hour.haze),
      uTint: toLight(hour.tint),
      uTintAmount: hour.tintAmount,
      uGlow: toLight(hour.glow),
      uSun: toLight(mix(hour.sun, [255, 226, 130], hour.lowSun * 0.4)),
      uSunColor: toLight(hour.sun),

      uDisc: disc,
      uSide: Math.max(-1, Math.min(1, (disc[0] - WIDTH / 2) / 240)),
      uPower: (sky.isSun ? 1 : 0.42 * hour.lightStrength) * (1 - Math.min(1, weather.cover * 1.1)),
      uIsSun: sky.isSun,
      uLowSun: hour.lowSun,
      uBeams: hour.beams,
      uNight: hour.night,
      uMoon: hour.moon,
      uCover: weather.cover,
      uDark: sky.isSun ? 0 : hour.night * (1 - Math.sqrt(moonLight)) * (1 - weather.cover),
      uMoonPhase: sky.moonPhase,
      uAurora: state.aurora,
      uBolt: strike === null ? [0, 0, 0] : [strike.x, strike.seed, strike.fade],
      uFlash: strike === null ? 0 : strike.flash,
      uMist: toLight(hour.mist),
      uMistAmount: clamp(getMistAmount(state, hour)) * (view.mist ?? 1),
      uAir: view.air,
      uCloudShade: view.cloudShade ?? 1,
      uCityPlace: getCityPlace(view.city),
      uGrassWaves: 0,
      uSandDrift: 0,
      uHeat: 0,
      uBloom: -1,
      uBlossom: 0,
      uBarren: 0,
      uGreenShine: 0,
      uMirrorOnWater: false,
      uFogMirror: 0,
      uWisps: [0, 1],
      uRays: [0, 0, 0, 1],
      uShade: [0, 0],
      uSwell: 1,
      uSand: view.sand ?? NO_COLOR,
      uShallow: view.shallow ?? NO_COLOR,
      uFog: weather.fog,
      uFogReach: view.fogReach ?? 0.75,
      uSkyFog: view.skyFog ?? 0.75,
      uRain: weather.rain,
      uSnow: weather.snow,
      uHail: weather.hail,
      uLamp: hour.lamp,
      uLamps: [...lamps, ...new Array(MOST_LAMPS).fill(NO_LAMP)].slice(0, MOST_LAMPS),
      uPathColor: toLight(hour.light),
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
