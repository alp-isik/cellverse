// What a painted view shows now, from the real world: the hour and the sun of the place, the moon, the season and the
// date, the weather, the northern lights and the city. picture-flow.js lets all of it change softly. It makes the state
// that draw in engine/scene.js takes.

import { prefersLessMotion } from "../core/device.js";
import { pseudoRandom } from "../core/math.js";
import { getDateAtHour, getPageTime, toShownTime } from "../core/time.js";
import { getTestValue } from "../core/test-values.js";
import {
  getMonthRainAt,
  getMonthTemperaturesAt,
  getPlaceSeasons,
  hasCoconutPalmsAt,
} from "../place/climate.js";
import { place } from "../place/place.js";
import { getLandAt, getMountainShare } from "../place/land.js";
import { getOpenSeaAt } from "../place/waves.js";
import { VIEW_TOP } from "../world/drawing/canvas.js";
import { getShownWaterKind } from "../world/land/water.js";
import { addMoonToSky, getMoonPlace, getMoonStrength } from "../world/sky/moon.js";
import { getAuroraStrength } from "../world/sky/aurora.js";
import { getStarTurn } from "../world/globe/sky-bodies.js";
import { getSkyColors } from "../world/sky/sky-colors.js";
import { TWILIGHT_DEGREES, getPlaceInPicture, getSunDate, getSunPlace } from "../world/sky/sun.js";
import { getSnowfallShare } from "../world/weather/snow.js";
import { getStrike } from "../world/weather/thunder.js";
import { getShownWeatherKind, getWeatherLook, weather } from "../world/weather/weather.js";
import {
  getWindSpeed,
  getWindTravel,
  getWindWay,
  isTooStormyToBeOut,
} from "../world/weather/wind.js";
import { getDrift } from "./engine/depth.js";
import { DAY_SECONDS, clamp, step } from "./engine/math.js";
import { getSeason } from "./engine/season.js";
import { findSkyline, getLitWindows, getPaintedCity } from "./painted-city.js";
import { getPaintedSetting } from "./painted-settings.js";
import { makePictureFlow } from "./picture-flow.js";
import { getCityPlace } from "./views/sky/places.js";
import {
  getDryness,
  getGreenWinterStage,
  getHighLandYear,
  getLowWater,
  getNorthMonth,
  getSeasonMoment,
  getSeasonShare,
  getStage,
  getSteppeSnow,
  getSteppeYear,
  getTemperateYear,
  getTundraYear,
  getWaking,
} from "./season-stage.js";

// One step of the grid of the page is 2 units of a painted view.
const UNITS_PER_STEP = 2;
// A long snowfall in a green season turns this much of the ground white (see snowfall in engine/season.js).
const MOST_FRESH_SNOW = 0.62;
// The flash of the lightning over the whole picture, at its brightest.
const FLASH = 0.35;
// The longest step of a change in one frame. After a rest, like in a tab in the background, it goes on from where it was.
const LONGEST_STEP_SECONDS = 0.1;

// The weather for the painted view, from the look of a weather (see WEATHER_LOOKS in world/weather/weather.js) and the
// wind in km/h. A half cloudy sky is still blue: it gets more clouds, and only a covered one turns grey.
export function getPaintedWeather(look, windSpeed, isStormy) {
  const { cloudCover, rain, snow, hail, fog, storm = look.thunder ? 1 : 0 } = look;
  // Nothing falls out of a blue sky, and fog hides all of it.
  const clouds = Math.max(cloudCover, step(rain + snow + hail, 0, 0.1), step(fog, 0, 0.6));
  const cover = clouds <= 0.5 ? clouds * 0.36 : 0.18 + (clouds - 0.5) * 1.54;
  return {
    cover,
    clouds,
    highClouds: look.highClouds ?? 0,
    rain,
    snow,
    hail,
    fog,
    // Drops and flakes in the air hide what is far away. In a storm the wind keeps it clearer.
    veil:
      0.16 * step(rain, 0, 0.1) * (1 - step(rain, 0.3, 0.6)) +
      0.24 * step(rain, 0.55, 1) * (1 - 0.7 * storm) +
      0.08 * step(snow, 0, 0.3) +
      0.4 * step(snow, 0.35, 1),
    lumps: getLumps(rain, snow, Math.max(storm, hail)) * (1 - step(fog, 0, 0.6)),
    // How light the grey is: before snow it is pale, and in rain dark.
    paleness:
      0.1 * (1 - step(rain, 0, 0.5)) + 0.16 * step(snow, 0, 0.4) - 0.24 * step(snow, 0.4, 1),
    wind: Math.min(2.3, 0.3 + windSpeed * 0.045),
    // The side it blows to.
    side: (look.windAcross ?? 1) < 0 ? -1 : 1,
    slant: getFallSlant(windSpeed, look.windAcross ?? 1),
    isStormy,
  };
}

// How clear the lumps of a covered sky are: a storm has heavy heaps, steady rain long dark folds, and a sky of drizzle or snow
// is one grey sheet.
function getLumps(rain, snow, storm) {
  const dry = 0.55 - 0.25 * step(rain, 0, 0.12);
  const wet = dry + 0.5 * step(rain, 0.2, 0.75);
  return Math.max(storm, Math.min(1, wet) * (1 - 0.7 * step(snow, 0, 0.4)));
}

// Rain falls about 8 m/s, and near the ground it meets half of the wind that the service measures.
const FALL_SPEED = 8;
const MOST_SLANT = 0.8;

// How far a drop goes to the side for each unit that it falls: over 0 to the right. windSpeed: in km/h. across: see getWindWay.
export function getFallSlant(windSpeed, across) {
  return across * Math.min(MOST_SLANT, (0.5 * windSpeed) / 3.6 / FALL_SPEED);
}

const toUnits = ({ x, y }) => ({ x: x * UNITS_PER_STEP, y: (y - VIEW_TOP) * UNITS_PER_STEP });

// The sky of an hour: { hour, sunTimes, colors, isSun, sun, moon, light }. sun and moon: { x, y } in units, in a picture that
// looks to the noon sun, and { height, azimuth } for one with a compass of its own. moon has its phase and tilt too (see
// getMoonPlace in world/sky/moon.js). light: the one of them that lights the land, or null in a night with no moon.
// isSun: it is the sun, also while its light still comes from behind the horizon, in the civil twilight.
export function getPaintedSky({ hour, sunTimes, moon, look }) {
  const sunPlace = getSunPlace(hour, sunTimes);
  const isSun = sunPlace.height > -TWILIGHT_DEGREES;
  const sun = { ...toUnits(getPlaceInPicture(sunPlace, sunTimes.latitude)), ...sunPlace };
  const moonPlace = getMoonPlace(hour, sunTimes, moon);
  const moonNow = {
    ...toUnits(getPlaceInPicture(moonPlace, sunTimes.latitude)),
    ...moonPlace,
    phase: moon.phase,
  };
  const strength = getMoonStrength(moon.phase, moonPlace.height);
  return {
    hour,
    sunTimes,
    isSun,
    sunHeight: sun.height,
    sun,
    moon: moonNow,
    light: isSun ? sun : moonPlace.isUp ? moonNow : null,
    colors: addMoonToSky(getSkyColors(hour, sunTimes), strength, isSun, look.cloudCover),
  };
}

// The summer of engine/season.js: what a view shows that has a wet and a dry season.
const SUMMER = 1;
// The winter of a hot desert: some rain, fresh green and cool nights.
const WARM_WINTER = 0.35;

// The date at the place: { month (from 0), dayShare (how much of the month has passed) }.
function getPaintedDate() {
  const date = toShownTime(getSunDate(getPageTime()));
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return { month: date.getMonth(), dayShare: (date.getDate() - 0.5) / daysInMonth };
}

// Only the sea stays open: a lake and a river freeze, also the ones in a city by the sea.
export function canWaterFreeze({ isFreshWater = false }, waterKind) {
  return isFreshWater || waterKind !== "sea";
}

// So much snow, in m, covers all: 1 cm leaves most of the grass, and 15 cm nothing.
const FULL_SNOW_DEPTH = 0.15;
// The service knows the snow of today. On the days beside it, that snow turns into the usual one of the season: snow comes and
// melts over days, not at midnight.
const SNOW_CHANGE_DAYS = 3;

// How far the page is from today at the place, in days: 0 from one midnight to the next.
function getDaysFromToday() {
  const now = new Date();
  const pageTime = getPageTime();
  const toStart = getDateAtHour(now, 0) - pageTime;
  const fromEnd = pageTime - getDateAtHour(now, 24);
  return Math.max(0, toStart, fromEnd) / (DAY_SECONDS * 1000);
}

// How much snow lies now, from 0 to 1, by the weather service. getUsualSnow: gives the snow that usually lies on this day.
// null: not known, or the page shows another time of the year.
function getRealSnow(climateSeason, month, getUsualSnow) {
  const { latitude, longitude } = place;
  const days = getDaysFromToday();
  const isSeasonNow = getPlaceSeasons(latitude, longitude)?.[month] === climateSeason;
  if (weather.snowDepth === null || days >= SNOW_CHANGE_DAYS || !isSeasonNow) {
    return null;
  }
  const measured = Math.sqrt(clamp(weather.snowDepth / FULL_SNOW_DEPTH));
  return measured + (getUsualSnow() - measured) * (days / SNOW_CHANGE_DAYS);
}

// The high mountains of a picture keep a part of their usual snow when none lies in the town, which the service measures.
const SNOW_ON_TOPS = 0.3;
// The service has no snow on the ice of Antarctica.
const ICE_CONTINENT = -60;

// Where a view is in its year, for getSeason in engine/season.js: the calendar and the climate, and the snow that really lies.
function getPaintedStage(view, season, date) {
  // A mild winter is a winter in the climate.
  const climateSeason = season === "mildWinter" ? "winter" : season;
  const getSnowOfDay = () => getSeason(getUsualStage(view, season, date, null)).snow;
  const realSnow =
    place.latitude < ICE_CONTINENT ? null : getRealSnow(climateSeason, date.month, getSnowOfDay);
  const stage = getUsualStage(view, season, date, realSnow);
  if (realSnow === null) {
    return stage;
  }
  const usual = getSeason(stage).snow;
  const onTops = view.hasHighTops ? SNOW_ON_TOPS * usual : 0;
  return { ...stage, snow: Math.max(realSnow, onTops), snowfall: getFreshSnow() };
}

// Where the coldest month is this warm, in degrees C, the grass follows the rain and not the cold.
const DRY_GRASS_FROM = 5;

const getFreshSnow = () => getSnowfallShare() * MOST_FRESH_SNOW;

function getUsualStage(view, season, { month, dayShare }, realSnow) {
  const climateSeason = season === "mildWinter" ? "winter" : season;
  const freshSnow = getFreshSnow();
  if (view.followsRiver) {
    const monthRain = getMonthRainAt(place.latitude, place.longitude);
    return { at: SUMMER, dry: monthRain === null ? 0 : getLowWater(monthRain, month, dayShare) };
  }
  if (view.followsRain) {
    const monthRain = getMonthRainAt(place.latitude, place.longitude);
    const dryness = monthRain === null ? {} : getDryness(monthRain, month, dayShare);
    if (!view.hasGreenWinter) {
      return { at: SUMMER, ...dryness };
    }
    return {
      at: getGreenWinterStage(getNorthMonth(month, dayShare, place.latitude)),
      ...dryness,
      snowfall: freshSnow,
    };
  }
  if (view.isHighLand) {
    const temperatures = getMonthTemperaturesAt(place.latitude, place.longitude);
    const monthRain = getMonthRainAt(place.latitude, place.longitude);
    if (temperatures === null || monthRain === null) {
      return { at: SUMMER, snowfall: freshSnow };
    }
    const year = getHighLandYear(temperatures, monthRain, place, month, dayShare);
    return { ...year, snowfall: Math.max(year.snowfall, freshSnow) };
  }
  if (view.isTundra) {
    const temperatures = getMonthTemperaturesAt(place.latitude, place.longitude);
    if (temperatures === null) {
      return { at: SUMMER, snowfall: freshSnow };
    }
    const { latitude, longitude } = place;
    const isSea = getShownWaterKind() === "sea";
    const year = getTundraYear(temperatures, { latitude, longitude, isSea }, month, dayShare);
    return { ...year, snowfall: Math.max(year.snowfall, freshSnow) };
  }
  if (view.isWarmAllYear) {
    return {
      at: season === "winter" ? WARM_WINTER : SUMMER,
      snowfall: freshSnow,
    };
  }
  const monthSeasons = getPlaceSeasons(place.latitude, place.longitude);
  const share = getSeasonShare(monthSeasons, climateSeason, month, dayShare);
  const temperatures = getMonthTemperaturesAt(place.latitude, place.longitude);
  const monthRain = getMonthRainAt(place.latitude, place.longitude);
  const isKnown = temperatures !== null && monthRain !== null && monthSeasons !== null;
  if (view.isSteppe) {
    const { mostSnow, ...grass } = isKnown
      ? getSteppeYear(temperatures, monthRain, month, dayShare)
      : { mostSnow: Infinity };
    const when = isKnown ? getSeasonMoment(monthSeasons, climateSeason, month, dayShare) : null;
    return {
      // Also a winter that is mild by its mean temperature has snow there.
      at: Math.min(mostSnow, getStage(climateSeason, share)),
      ...grass,
      ...(when !== null && {
        snow: getSteppeSnow(temperatures, monthRain, mostSnow, when),
        ...getWaking(temperatures, climateSeason, when),
      }),
      snowfall: freshSnow,
    };
  }
  const climate = { monthTemperatures: temperatures, monthRain, monthSeasons };
  const year = isKnown ? getTemperateYear(climate, season, month, dayShare, realSnow) : null;
  // The sky view stands for every land, also one where the grass gets dry.
  const canDry = view.isSky && isKnown && Math.min(...temperatures) >= DRY_GRASS_FROM;
  return {
    ...(year ?? { at: getStage(season, share), isMild: season === "mildWinter" }),
    ...(canDry && getDryness(monthRain, month, dayShare)),
    snowfall: freshSnow,
    canFreeze: canWaterFreeze(view, getShownWaterKind()),
  };
}

// The sky is dark enough for the northern lights when the sun is this many degrees under the horizon: from the first
// number on they show, and at the second one they are as bright as they get.
const DARK_FROM = 6;
const DARK_AT = 12;

// The northern lights show in each dark, clear night, not only in winter: from late summer on, and in the polar night also
// by day.
function getAurora({ colors, sunHeight }, look) {
  const dark = clamp((-sunHeight - DARK_FROM) / (DARK_AT - DARK_FROM));
  return look.aurora * colors.starBrightness * (1 - look.cloudCover) * dark;
}

// The first lightning comes when most of the storm is there.
const HAS_LIGHTNING = 0.6;

const INSIDE_CLOUDS = 0.35;

// The lightning of a storm, in units: { x, seed, fade, isInside, flash }, or null between two strikes.
function getPaintedStrike(look, time) {
  if (look.storm < HAS_LIGHTNING) {
    return null;
  }
  const { number, fade } = getStrike(time);
  if (fade === 0) {
    return null;
  }
  const x = 60 + 520 * pseudoRandom(number, 2);
  // Some lightning stays inside the clouds and only lights them up.
  const isInside = pseudoRandom(number, 3) < INSIDE_CLOUDS;
  return { x, seed: number % 1000, fade, isInside, flash: prefersLessMotion() ? 0 : FLASH * fade };
}

// The clock of everything that moves: it starts at the date and hour of the page, so each day and hour has other
// people, and runs on with the world clock. It does not jump with the hour slider.
let clockStart = null;

function getLiveSeconds(worldSeconds) {
  if (clockStart === null) {
    const shown = toShownTime(getPageTime());
    clockStart =
      Date.UTC(
        shown.getFullYear(),
        shown.getMonth(),
        shown.getDate(),
        shown.getHours(),
        shown.getMinutes(),
      ) / 1000;
  }
  return clockStart + worldSeconds;
}

// So much rain in a year, in mm, and a place has its first trees, or many.
const TREES_FROM_MM = 220;
const MANY_TREES_MM = 800;

// What lies on the horizon of the sky view: how high the hills are and how many trees there are (both from 0 to 1), if there
// is water, how many people live there, and the id of its painted skyline, or null.
function getSight() {
  const { latitude, longitude, city } = place;
  const rain = getMonthRainAt(latitude, longitude)?.reduce((sum, value) => sum + value, 0);
  const summer = Math.max(...(getMonthTemperaturesAt(latitude, longitude) ?? [20]));
  const trees = clamp(((rain ?? 600) - TREES_FROM_MM) / (MANY_TREES_MM - TREES_FROM_MM));
  return {
    hills: getMountainShare(getLandAt(latitude, longitude)),
    // Where the summer stays under 10 °C, no tree grows.
    trees: trees * clamp((summer - 9) / 4),
    hasWater: getShownWaterKind() !== "none",
    people: city?.population ?? 0,
    skyline: findSkyline(place)?.id ?? null,
  };
}

// How far the stars have turned over the place at an hour, in radians.
function getPlaceStarTurn({ hour, sunTimes }) {
  // The sun stands over this longitude, counted from the place.
  const sunPoint = { longitude: -15 * (hour - sunTimes.solarNoon) };
  return getStarTurn(sunPoint, getDayOfYear());
}

function getDayOfYear() {
  const date = toShownTime(getSunDate(getPageTime()));
  return (date - new Date(date.getFullYear(), 0, 1)) / (DAY_SECONDS * 1000);
}

const flow = makePictureFlow();
let lastFlowMs = 0;

// How far the wind has carried the clouds: { across, away } in seconds of a normal wind, and how far it has blown what is
// small (blown). Each step goes the way that the wind blows then, so a new wind only changes the way from now on.
let carried = null;

function getCarried(cloudTravel, windTravel, { windAcross, windAway }, isAtOnce) {
  if (carried === null || isAtOnce) {
    const [across, away] = [cloudTravel * windAcross, cloudTravel * windAway];
    carried = { across, away, blown: carried?.blown ?? 0 };
  } else {
    const more = cloudTravel - carried.cloudTravel;
    carried.across += more * windAcross;
    carried.away += more * windAway;
    carried.blown += (windTravel - carried.windTravel) * windAcross;
  }
  Object.assign(carried, { cloudTravel, windTravel });
  return { across: carried.across, away: carried.away, blown: carried.blown };
}

// What shows of the hour, the season and the weather in this frame: they come softly (see picture-flow.js).
function getShownPicture({ view, season }, date, { hour, sunTimes, moon }, isAtOnce) {
  const nowMs = performance.now();
  const seconds = Math.min(LONGEST_STEP_SECONDS, (nowMs - lastFlowMs) / 1000);
  lastFlowMs = nowMs;
  const look = getWeatherLook();
  const isStormy = isTooStormyToBeOut();
  // Most views look to the sun of noon: to the south, and in the southern half of the world to the north.
  const windWay = getWindWay(view.compass?.middle ?? (place.latitude >= 0 ? 180 : 0));
  const now = {
    hour,
    sunTimes,
    moon,
    look: {
      ...look,
      wind: getWindSpeed(),
      windAcross: windWay.across,
      windAway: windWay.away,
      storm: look.thunder ? 1 : 0,
      aurora: getAuroraStrength(getPageTime(), place),
    },
    kind: getShownWeatherKind(),
    season: getSeason(getPaintedStage(view, season, date)),
    // Another view has another picture, so nothing goes over from one to the other.
    placeKey: [place.latitude, place.longitude, view.id].join(" "),
  };
  const shown = flow.step(now, { seconds, isAtOnce, isCalm: prefersLessMotion() });
  // Everybody goes home when the weather gets rough, not at the click.
  const isRoughNow = isStormy && (!look.thunder || shown.look.storm > HAS_LIGHTNING);
  return { ...shown, isStormy: isRoughNow };
}

// painted: { view, season }, see painted-scenes.js. sky: the state of the sky of this frame. worldSeconds: the world
// clock (see core/time.js). isAtOnce: true for no slow change.
export function getPaintedState({ view, season }, sky, worldSeconds, isAtOnce) {
  const time = getLiveSeconds(worldSeconds);
  const date = getPaintedDate();
  const shown = getShownPicture({ view, season }, date, sky, isAtOnce);
  const { look } = shown;
  const sight = view.isSky ? getSight() : null;
  const paintedSky = getPaintedSky(shown);
  const isDrifting = getPaintedSetting("camera") === "drift" && !prefersLessMotion();
  const windTravel = getWindTravel(worldSeconds) + (clockStart % 100000);
  const cloudTravel = windTravel + shown.cloudPush;
  return {
    sky: paintedSky,
    // Who is out follows the clock of the page, and does not run through the hours with the light.
    clock: sky.hour,
    season: shown.season,
    // For work that has its time in the year, like the olive harvest.
    yearMonth: getNorthMonth(date.month, date.dayShare, place.latitude),
    // True where coconut palms grow by the sea.
    hasCoconuts: hasCoconutPalmsAt(place.latitude, place.longitude),
    place: { latitude: place.latitude, longitude: place.longitude },
    // The water near the place: "sea", "lake", "river" or "none".
    waterKind: getShownWaterKind(),
    // ?life=all shows also who rests for now (see resting.js).
    isEverybodyOut: getTestValue("life") === "all",
    // How open the sea is, from 0 (a fjord) to 1 (an ocean), for a view with waves.
    openSea: view.hasSurf ? (getOpenSeaAt(place.latitude, place.longitude) ?? 0) : 0,
    fadeNumber: shown.fadeNumber,
    isChanging: shown.isMoving,
    weather: getPaintedWeather(look, look.wind, shown.isStormy),
    time,
    windTravel,
    cloudTravel,
    carried: getCarried(cloudTravel, windTravel, look, isAtOnce),
    isCloudAtOnce: isAtOnce === true,
    aurora: getAurora(paintedSky, look),
    strike: getPaintedStrike(look, worldSeconds),
    starTurn: getPlaceStarTurn(shown),
    sight,
    // The column that a narrow screen shows, when it follows from the place and not only from the view.
    focus: sight?.skyline ? getCityPlace(sight.skyline).focus : undefined,
    // Only a view with a far shore has a place for the city.
    city: view.city === undefined ? null : getPaintedCity(place),
    litWindows: getLitWindows(paintedSky.hour % 24),
    look: isDrifting ? getDrift(time) : 0,
  };
}
