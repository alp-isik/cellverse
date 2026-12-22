// The app at a real place and moment, for a unit test: which view shows, and in which state. A test file must mock 3 parts
// first, see world-climate.test.js.

import { getCurrentHour, setPageTime, setShownTimeZone } from "../../src/core/time.js";
import { getSeason as getShareOfSeason } from "../../src/painted/engine/season.js";
import { getPaintedScene } from "../../src/painted/painted-scenes.js";
import { getPaintedState } from "../../src/painted/painted-state.js";
import { getMonthTemperaturesAt, isClimateFileRead } from "../../src/place/climate.js";
import { getGridLandAt } from "../../src/place/land.js";
import { place } from "../../src/place/place.js";
import { getOpenSeaAt } from "../../src/place/waves.js";
import { getSceneOfSeason } from "../../src/world/camera.js";
import { setPlaceWaterKind } from "../../src/world/land/water.js";
import { getSeason } from "../../src/world/season.js";
import { getMoonPhase } from "../../src/world/sky/moon.js";
import { getPlaceSunTimes, getSkyLightPosition } from "../../src/world/sky/sun.js";
import { CITIES } from "./cities.js";

const WATERS = { sea: "seaKm", lake: "lakeKm", river: "riverKm" };

// What OpenStreetMap would answer for the city that shows (see place/osm-water.js).
export function getSavedWater(latitude, longitude) {
  const [, , , , , water] = CITIES.find((city) => city[2] === latitude && city[3] === longitude);
  const far = { seaKm: Infinity, lakeKm: Infinity, riverKm: Infinity };
  return water === "none" ? far : { ...far, [WATERS[water]]: 0.5 };
}

// Moves the app to a city of cities.js, and waits until its files are read.
export async function goTo(name) {
  const [, country, latitude, longitude, thousands, water] = CITIES.find(
    (city) => city[0] === name,
  );
  const city = { name, country_code: country, population: thousands * 1000 };
  Object.assign(place, { latitude, longitude, name, city });
  setPlaceWaterKind(water);
  const isRead = () =>
    getGridLandAt(latitude, longitude) !== null &&
    isClimateFileRead(latitude, longitude) &&
    getOpenSeaAt(latitude, longitude) !== null;
  while (!isRead()) {
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  return { latitude, longitude, temperatures: getMonthTemperaturesAt(latitude, longitude) };
}

// The view and its state at a moment, like "2026-04-28T17:00Z": { view, season, stage, look, ...the painted state }. look: how
// much snow, ice and fallen leaves there are, from 0 to 1.
export function getWorldAt(utc, zone = "UTC") {
  setShownTimeZone(zone);
  const now = new Date(utc);
  setPageTime(now);
  const painted = getPaintedScene(getSceneOfSeason(getSeason(now)));
  const hour = getCurrentHour(now);
  const sunTimes = getPlaceSunTimes(now);
  const sky = {
    hour,
    sunTimes,
    moonPhase: getMoonPhase(now),
    skyColors: {},
    lightPosition: getSkyLightPosition(hour, sunTimes),
  };
  const state = getPaintedState(painted, sky, 0);
  return {
    ...state,
    view: painted.view.id,
    season: painted.season,
    look: getShareOfSeason(state.stage),
  };
}
