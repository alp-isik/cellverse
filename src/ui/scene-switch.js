// The arrows through the scenes of a city, beside the menu button: "< 1 / 2 >". Only a city with more than one painting of its
// own has them (see painted/cities/cities.js). The hour and the weather pick the first scene, and a choice stays until the
// visitor goes to another place. On a touch screen a swipe over the picture does the same. They rest with the menu button (see
// menu/menu-rest.js).

import { getCityScenes, prepareNextScene, stepCityScene } from "../painted/painted-scenes.js";
import { isGlobeShown } from "../world/globe/globe.js";

const group = document.getElementById("scene-switch");
const count = document.getElementById("scene-count");
const message = document.getElementById("scene-message");
// A finger that goes so many CSS pixels to the side, and mostly to the side, is a swipe.
const SWIPE_PIXELS = 50;
const MOST_SLANT = 0.6;

let shownText = "";
// Where the one finger went down, or null.
let swipeStart = null;

function getScenes() {
  return isGlobeShown() ? null : getCityScenes();
}

function updateSwitch() {
  const scenes = getScenes();
  group.hidden = scenes === null;
  if (scenes === null) {
    return;
  }
  const text = `${scenes.index + 1} / ${scenes.count}`;
  if (text !== shownText) {
    shownText = text;
    count.textContent = text;
  }
  // Nobody presses an arrow while they rest.
  if (!document.body.classList.contains("resting")) {
    prepareNextScene();
  }
}

function step(steps) {
  if (getScenes() === null) {
    return;
  }
  stepCityScene(steps);
  updateSwitch();
  const { index, count: all, name } = getScenes();
  // Only after a choice: a scene that comes by itself does not talk.
  message.textContent = `Scene ${index + 1} of ${all}: ${name}`;
}

function startSwipe(event) {
  const isOnControl =
    event.target.closest("button, input, a, #menu, #city-search, #rotate-hint") !== null;
  const [finger] = event.touches;
  // 2 fingers zoom the page.
  swipeStart =
    event.touches.length > 1 || isOnControl ? null : { x: finger.clientX, y: finger.clientY };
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
    step(x < 0 ? 1 : -1);
  }
}

document.getElementById("scene-previous").addEventListener("click", () => step(-1));
document.getElementById("scene-next").addEventListener("click", () => step(1));
document.addEventListener("touchstart", startSwipe, { passive: true });
document.addEventListener("touchend", endSwipe, { passive: true });
document.addEventListener("touchcancel", () => {
  swipeStart = null;
});
updateSwitch();
setInterval(updateSwitch, 200);
