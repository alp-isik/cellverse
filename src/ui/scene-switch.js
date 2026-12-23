// The arrows through the scenes of the place: "< 1 / 9 >". A place with one scene has none. After a pick of another landscape in
// the menu, they go through the landscapes. The hour and the weather pick the first scene of a city, and a choice stays until the
// visitor goes to another place. On a touch screen a swipe over the picture does the same, and a tour goes on by itself.

import {
  getSceneChoices,
  getSceneSteps,
  prepareScenesBeside,
  stepScene,
} from "../painted/painted-scenes.js";
import { getTourSteps } from "../world/camera.js";
import { isGlobeShown } from "../world/globe/globe.js";
import { isPageZoomed } from "./page-zoom.js";
import { saySceneOnce } from "./scene-name.js";

const group = document.getElementById("scene-switch");
const count = document.getElementById("scene-count");
// A finger that goes so many CSS pixels to the side, and mostly to the side, is a swipe.
const SWIPE_PIXELS = 50;
const MOST_SLANT = 0.6;

let shownText = "";
let shownTourSteps = 0;
// Where the one finger went down, or null.
let swipeStart = null;

function getSteps() {
  return isGlobeShown() ? null : getSceneSteps();
}

function updateSwitch() {
  const steps = getSteps();
  group.hidden = steps === null;
  if (steps === null) {
    return;
  }
  const text = `${steps.index + 1} / ${steps.scenes.length}`;
  if (text !== shownText) {
    shownText = text;
    count.textContent = text;
  }
  // On a slow line the art of a scene takes seconds: until it shows, the number breathes.
  group.classList.toggle("is-coming", getSceneChoices().isComing);
  prepareScenesBeside();
}

// The scene that is so many steps further, around at the ends.
export function stepShownScene(step) {
  if (getSteps() === null) {
    return;
  }
  stepScene(step);
  updateSwitch();
  const { scenes, index } = getSteps();
  saySceneOnce(scenes[index].view, `Scene ${index + 1} of ${scenes.length}: `);
}

// The tour goes through the seasons and their scenes by itself (see world/camera.js). In a city it also goes through the
// paintings of the city.
function followTour() {
  const steps = getTourSteps();
  const isNext = steps > shownTourSteps;
  shownTourSteps = steps;
  const shown = getSteps();
  if (isNext && shown !== null && shown.scenes[shown.index].sceneName === undefined) {
    stepShownScene(1);
  }
}

function startSwipe(event) {
  const isOnControl =
    event.target.closest("button, input, a, #menu, #corner, #city-search, #rotate-hint") !== null;
  const [finger] = event.touches;
  // 2 fingers zoom the page, and then one finger moves it.
  const isForPage = event.touches.length > 1 || isPageZoomed();
  swipeStart = isForPage || isOnControl ? null : { x: finger.clientX, y: finger.clientY };
}

function endSwipe(event) {
  if (swipeStart === null) {
    return;
  }
  const [finger] = event.changedTouches;
  const x = finger.clientX - swipeStart.x;
  const y = finger.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(x) >= SWIPE_PIXELS && Math.abs(y) <= Math.abs(x) * MOST_SLANT) {
    // The next scene comes in from the right.
    stepShownScene(x < 0 ? 1 : -1);
  }
}

document.getElementById("scene-previous").addEventListener("click", () => stepShownScene(-1));
document.getElementById("scene-next").addEventListener("click", () => stepShownScene(1));
document.addEventListener("touchstart", startSwipe, { passive: true });
document.addEventListener("touchend", endSwipe, { passive: true });
document.addEventListener("touchcancel", () => {
  swipeStart = null;
});
updateSwitch();
setInterval(() => {
  followTour();
  updateSwitch();
}, 200);
