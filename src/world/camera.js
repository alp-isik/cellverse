// Which scene of the place shows: the one of the season, or in a tour each one in turn. ?tour=slow or ?tour=fast in the address
// starts a tour (?tour alone is slow), and ?tour=paused stops it where it is. A visitor who asked the system for less motion
// (prefers-reduced-motion) gets a tour from the address paused, until the visitor starts it.
// The picture changes to the next scene by itself (see painted/painted-pictures.js).

import { getPlaceKey } from "../core/place-cache.js";
import { getTestValue, setTestValue } from "../core/test-values.js";
import { prefersLessMotion } from "../core/device.js";
import { place } from "../place/place.js";
import { SEASON_OF_SCENE, getPlaceSceneRing, getSeason } from "./season.js";

// How long the tour stays at one scene, for each tour speed.
const TOUR_SECONDS_PER_SCENE = { slow: 20, fast: 5 };

// The scenes of the shown place, by their names, and the number of the one that shows (null before the first frame).
let ring = [];
let shownIndex = null;
// The tour that runs: { startIndex, startTime, secondsPerScene }, or null.
let tour = null;
// How many times the tour that runs went on.
let tourSteps = 0;

// Returns the tour speed from the address: "slow", "fast", "paused", or null when there is no tour.
export function getTourSpeed() {
  const tourValue = getTestValue("tour");
  if (tourValue === null) {
    return null;
  }
  if (tourValue === "fast" || tourValue === "paused") {
    return tourValue;
  }
  return "slow";
}

export function isTourMode() {
  if (getTourSpeed() !== null) {
    return true;
  }
  return false;
}

// The arrows through the scenes of a city follow it (see ui/scene-switch.js).
export function getTourSteps() {
  return tourSteps;
}

// Runs once when the page starts (see frame-loop.js).
export function pauseTourFromAddress() {
  if (prefersLessMotion() && isTourMode() && getTourSpeed() !== "paused") {
    setTestValue("tour", "paused");
  }
}

// The name of the scene that shows, or null before the first frame.
export function getSceneInView() {
  if (shownIndex === null) {
    return null;
  }
  return ring[shownIndex];
}

// The season that shows: in a tour the season of the scene, else the season of the date.
export function getSeasonInView(now) {
  const sceneInView = getSceneInView();
  if (isTourMode() && sceneInView !== null) {
    return SEASON_OF_SCENE[sceneInView];
  }
  return getSeason(now);
}

// The scene of the season that the visitor picked in the menu: { placeKey, name }, or null. It ends with the place.
let picked = null;

const getShownPlaceKey = () => getPlaceKey(place.latitude, place.longitude);

// name: null takes the pick back.
export function pickSceneName(name) {
  picked = name === null ? null : { placeKey: getShownPlaceKey(), name };
}

// The picked scene, or the one from ?scene=, or null.
export function getPickedSceneName() {
  if (picked !== null && picked.placeKey !== getShownPlaceKey()) {
    picked = null;
  }
  return picked?.name ?? getTestValue("scene");
}

// Which scene shows for the season: the picked one when it is a scene of the season at the place, or else the first scene of the
// season. Its other scenes show in the tour.
function getRestIndex(scenes, season) {
  const pickedScene = getPickedSceneName();
  const pickedIndex = scenes.indexOf(pickedScene);
  if (pickedIndex !== -1 && SEASON_OF_SCENE[pickedScene] === season) {
    return pickedIndex;
  }
  return scenes.findIndex((sceneName) => SEASON_OF_SCENE[sceneName] === season);
}

// The scene that shows for a season at the shown place, before the first frame of it.
export function getSceneOfSeason(season) {
  const scenes = getPlaceSceneRing(season);
  return scenes[getRestIndex(scenes, season)];
}

// Picks the scene for this frame. season is the season the clock shows. time: the real seconds.
export function updateCamera(season, time) {
  // A new place can have other seasons. Then a number means another scene, so it starts again on the shown season, and a tour
  // starts again from there.
  const newRing = getPlaceSceneRing(season);
  if (newRing.join(" ") !== ring.join(" ")) {
    ring = newRing;
    shownIndex = null;
    tour = null;
  }
  const speed = getTourSpeed();
  if (shownIndex === null || speed === null) {
    shownIndex = getRestIndex(ring, season);
  }
  // A paused tour stays where it is.
  if (speed === null || speed === "paused") {
    tour = null;
    tourSteps = 0;
    return;
  }
  // A new tour, or a new tour speed, goes on from the scene that shows now.
  const secondsPerScene = TOUR_SECONDS_PER_SCENE[speed];
  if (tour === null || tour.secondsPerScene !== secondsPerScene) {
    tour = { startIndex: shownIndex, startTime: time, secondsPerScene };
  }
  tourSteps = Math.floor((time - tour.startTime) / secondsPerScene);
  shownIndex = (tour.startIndex + tourSteps) % ring.length;
}
