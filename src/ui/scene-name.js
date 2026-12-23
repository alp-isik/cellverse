// The line of the place in the title: "Oslo, Norway". For some seconds a new scene has its name there: "Sognsvann, Oslo". It also
// comes back with the first move, tap or key after a rest (.resting, see menu/menu-rest.js). A screen reader hears the name
// once for each scene.

import { getPlaceKey } from "../core/place-cache.js";
import { prefersLessMotion } from "../core/device.js";
import { getSceneText, hasNoPainting } from "../painted/painted-scenes.js";
import { place } from "../place/place.js";
import { shortenPlaceName } from "./place-name.js";

const title = document.getElementById("title");
const placeLine = document.getElementById("place-line");
const message = document.getElementById("scene-message");
const NAME_SECONDS = 8;
// A longer name of a city is not said again in the extra line: that line has little room, and the place stands under it.
const LONGEST_NAME_IN_LINE = 20;
// The old text fades out, then the new one fades in, so 2 texts never lie on each other. The same time as in title.css.
const FADE_MS = 400;

let shownKey = "";
let shownView = null;
let saidKey = "";
let hasName = false;
let nameTimer = null;
let wasResting = false;
// The text that the line has, or gets at the end of the fade.
let nextText = "";
let fadeTimer = null;

const getKey = (view) => `${view.id} ${getPlaceKey(place.latitude, place.longitude)}`;

// The scene that shows and its place as one text, for a screen reader, or null when no painting shows.
export function getShownSceneText() {
  return shownView === null ? null : getSceneText(shownView, place.name);
}

// The city alone: the country comes back with the place. A place with no name shows its coordinates, and they stay whole.
const isUnnamed = () => /^\d/.test(place.name);
const getCityName = () => (isUnnamed() ? place.name : place.name.split(",")[0]);

// What the title says at a place with no painting, or null at every other one (see no-postcard.js).
export function getNoPostcardText(view = shownView) {
  if (view === null || !hasNoPainting(view)) {
    return null;
  }
  const isShort = !isUnnamed() && getCityName().length <= LONGEST_NAME_IN_LINE;
  return `No postcard of ${isShort ? getCityName() : "this place"} yet. This is its real sky.`;
}

// True for some seconds after a scene comes, and after a rest.
export const isSceneNameTime = () => hasName;

// Tells a screen reader which scene comes. steps: "Scene 2 of 6: " after a press on an arrow, which comes before the picture.
export function saySceneOnce(view, steps = "") {
  if (getKey(view) === saidKey) {
    return;
  }
  saidKey = getKey(view);
  message.textContent = steps + (getNoPostcardText(view) ?? getSceneText(view, place.name));
}

function startName() {
  hasName = true;
  clearTimeout(nameTimer);
  nameTimer = setTimeout(() => {
    hasName = false;
  }, NAME_SECONDS * 1000);
}

// Runs with each frame (see frame-loop.js). view: the painted view that shows now, or null for the globe and the plain sky.
export function showSceneName(view) {
  const key = view === null ? "" : getKey(view);
  if (key === shownKey) {
    return;
  }
  shownKey = key;
  shownView = view;
  if (view !== null) {
    saySceneOnce(view);
    startName();
  }
}

function getLineText() {
  if (shownView === null || !hasName || getNoPostcardText() !== null) {
    return shortenPlaceName(place.name);
  }
  return getSceneText(shownView, getCityName());
}

// Where the line is too short for the scene and its city, the name of the scene stands alone.
export function fitPlaceLine() {
  placeLine.textContent = nextText;
  const hasSceneName = shownView !== null && hasName && getNoPostcardText() === null;
  if (hasSceneName && placeLine.scrollWidth > placeLine.clientWidth) {
    placeLine.textContent = shownView.name;
  }
}

// Runs 10 times a second (see title.js).
export function updatePlaceLine() {
  const isResting = document.body.classList.contains("resting");
  if (wasResting && !isResting) {
    startName();
  }
  wasResting = isResting;
  const text = getLineText();
  if (text === nextText) {
    return;
  }
  const isFirst = nextText === "";
  nextText = text;
  clearTimeout(fadeTimer);
  if (isFirst || prefersLessMotion()) {
    fitPlaceLine();
    return;
  }
  title.classList.add("is-changing");
  fadeTimer = setTimeout(() => {
    fitPlaceLine();
    title.classList.remove("is-changing");
  }, FADE_MS);
}
