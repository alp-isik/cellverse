// What a painted view shows now, from the real world: the hour and the sun of the place, the moon, the season and the
// date, the weather, the northern lights and the city. It makes the state that draw in engine/scene.js takes.

import { prefersLessMotion } from "../core/device.js";
import { pseudoRandom } from "../core/math.js";
import { getPageTime, toShownTime } from "../core/time.js";
import { getTestValue } from "../core/test-values.js";
import { getMonthRainAt, getMonthTemperaturesAt, getPlaceSeasons } from "../place/climate.js";
import { place } from "../place/place.js";
import { getOpenSeaAt } from "../place/waves.js";
import { getPlaceBeachTrees } from "../world/season.js";
import { VIEW_TOP } from "../world/drawing/canvas.js";
import { getShownWaterKind } from "../world/land/water.js";
import { addMoonToSky, isMoonLitOnRight } from "../world/sky/moon.js";
import { isAuroraPlace } from "../world/sky/northern-lights.js";
import { getSkyColors } from "../world/sky/sky-colors.js";
import { getSunAzimuth, getSunDate, getSunHeight, isSunUp } from "../world/sky/sun.js";
import { getSnowfallShare } from "../world/weather/snow.js";
import { getStrike } from "../world/weather/thunder.js";
import { getShownWeatherKind, getWeatherLook } from "../world/weather/weather.js";
import { getWindSpeed, getWindTravel, isTooStormyToBeOut } from "../world/weather/wind.js";
import { getDrift } from "./engine/depth.js";
import { clamp } from "./engine/math.js";
import { getPaintedCity } from "./painted-city.js";
import { getPaintedSetting } from "./painted-settings.js";
import {
  getDryness,
  getGreenWinterStage,
  getHighLandYear,
  getLowWater,
  getNorthMonth,
  getSeasonShare,
  getStage,
  getSteppeYear,
  getTundraYear,
} from "./season-stage.js";

// One step of the drawn world is 2 units of a painted view.
const UNITS_PER_STEP = 2;
// A long snowfall in a green season turns this much of the ground white (see snowfall in engine/season.js).
const MOST_FRESH_SNOW = 0.62;
// The flash of the lightning over the whole picture, at its brightest.
const FLASH = 0.35;

// The weather for the painted view, from the look of a weather (see WEATHER_LOOKS in world/weather/weather.js) and the
// wind in km/h. A half cloudy sky is still blue: it gets more clouds, and only a covered one turns grey.
export function getPaintedWeather(look, windSpeed, isStormy) {
  const { cloudCover, rain, snow, hail, fog } = look;
  const cover = cloudCover <= 0.5 ? cloudCover * 0.36 : 0.18 + (cloudCover - 0.5) * 1.54;
  return {
    cover,
    clouds: cloudCover,
    rain,
    snow,
    hail,
    fog,
    wind: Math.min(2.3, 0.3 + windSpeed * 0.045),
    isStormy,
  };
}

// The sky of the hour, in units of the painted view. sky: the state of the frame (see getSkyState in frame-loop.js).
function getPaintedSky({ hour, sunTimes, moonPhase, lightPosition }) {
  const isSun = isSunUp(hour, sunTimes);
  return {
    hour,
    sunTimes,
    // The engine lights a growing moon on the right. South of the equator it is the other way around.
    moonPhase: isMoonLitOnRight(moonPhase) === moonPhase < 0.5 ? moonPhase : 1 - moonPhase,
    isSun,
    sunHeight: getSunHeight(hour, sunTimes),
    // For a view that looks to a real place on the compass.
    sunAzimuth: getSunAzimuth(hour, sunTimes),
    colors: addMoonToSky(getSkyColors(hour, sunTimes), moonPhase, isSun),
    light: {
      x: lightPosition.x * UNITS_PER_STEP,
      y: (lightPosition.y - VIEW_TOP) * UNITS_PER_STEP,
    },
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

function getPaintedStage(view, season, { month, dayShare }) {
  // A mild winter is a winter in the climate.
  const climateSeason = season === "mildWinter" ? "winter" : season;
  const freshSnow = getSnowfallShare() * MOST_FRESH_SNOW;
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
  const share = getSeasonShare(
    getPlaceSeasons(place.latitude, place.longitude),
    climateSeason,
    month,
    dayShare,
  );
  if (view.isSteppe) {
    const temperatures = getMonthTemperaturesAt(place.latitude, place.longitude);
    const monthRain = getMonthRainAt(place.latitude, place.longitude);
    const isKnown = temperatures !== null && monthRain !== null;
    const { mostSnow, ...grass } = isKnown
      ? getSteppeYear(temperatures, monthRain, month, dayShare)
      : { mostSnow: Infinity };
    return {
      // Also a winter that is mild by its mean temperature has snow there.
      at: Math.min(mostSnow, getStage(climateSeason, share)),
      ...grass,
      snowfall: freshSnow,
    };
  }
  return {
    at: getStage(season, share),
    isMild: season === "mildWinter",
    snowfall: freshSnow,
    // Only the sea stays open: a lake and a river freeze.
    canFreeze: getShownWaterKind() !== "sea",
  };
}

// The sky is dark enough for the northern lights when the sun is this many degrees under the horizon: from the first
// number on they show, and at the second one they are as bright as they get.
const DARK_FROM = 6;
const DARK_AT = 12;

// The northern lights show on dark, clear winter nights near the poles. In the tundra it is dark enough from late summer on,
// and in the polar night also by day.
function getAurora(view, season, { colors, sunHeight }, look) {
  const isWinter = season === "winter" || season === "mildWinter";
  if (!(isWinter || view.isTundra) || !isAuroraPlace(place.latitude)) {
    return 0;
  }
  const dark = view.isTundra ? clamp((-sunHeight - DARK_FROM) / (DARK_AT - DARK_FROM)) : 1;
  return colors.starBrightness * (1 - look.cloudCover) * dark;
}

// The lightning of a storm, in units: { x, seed, fade, flash }, or null between two strikes.
function getPaintedStrike(look, time) {
  if (!look.thunder) {
    return null;
  }
  const { number, fade } = getStrike(time);
  if (fade === 0) {
    return null;
  }
  const x = 60 + 520 * pseudoRandom(number, 2);
  return { x, seed: number % 1000, fade, flash: prefersLessMotion() ? 0 : FLASH * fade };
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

// painted: { view, season }, see painted-scenes.js. sky: the state of the sky of this frame. worldSeconds: the world
// clock (see core/time.js).
export function getPaintedState({ view, season }, sky, worldSeconds) {
  const look = getWeatherLook();
  const paintedSky = getPaintedSky(sky);
  const time = getLiveSeconds(worldSeconds);
  const date = getPaintedDate();
  const isDrifting = getPaintedSetting("camera") === "drift" && !prefersLessMotion();
  return {
    sky: paintedSky,
    stage: getPaintedStage(view, season, date),
    // For work that has its time in the year, like the olive harvest.
    yearMonth: getNorthMonth(date.month, date.dayShare, place.latitude),
    // Which trees grow by the sea at the place: "palms", "stonePines", "leafyTrees" or "birch".
    trees: getPlaceBeachTrees(),
    place: { latitude: place.latitude, longitude: place.longitude },
    // The water near the place: "sea", "lake", "river" or "none".
    waterKind: getShownWaterKind(),
    // ?life=all shows also who rests for now (see resting.js).
    isEverybodyOut: getTestValue("life") === "all",
    // How open the sea is, from 0 (a fjord) to 1 (an ocean), for a view with waves.
    openSea: view.hasSurf ? (getOpenSeaAt(place.latitude, place.longitude) ?? 0) : 0,
    // Another place and another weather come over the picture like another season.
    placeKey: [place.latitude, place.longitude, getShownWeatherKind()].join(" "),
    weather: getPaintedWeather(look, getWindSpeed(), isTooStormyToBeOut()),
    time,
    cloudTravel: getWindTravel(worldSeconds) + (clockStart % 100000),
    aurora: getAurora(view, season, paintedSky, look),
    strike: getPaintedStrike(look, worldSeconds),
    // Only a view with a far shore has a place for the city.
    city: view.city === undefined ? null : getPaintedCity(view, sky.skyColors),
    look: isDrifting ? getDrift(time) : 0,
  };
}
