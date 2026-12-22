// The name of the scene, over the place in the title: "Sognsvann" and under it "Oslo, Norway". It comes with a new scene,
// stays some seconds and goes. It comes back with the buttons of the page, at each move, tap or key (.resting, see
// menu/menu-rest.js and title.css). A screen reader hears it once for each scene.

import { getPlaceKey } from "../core/place-cache.js";
import { prefersLessMotion } from "../core/device.js";
import { getSceneLine, getSceneText } from "../painted/painted-scenes.js";
import { place } from "../place/place.js";

const title = document.getElementById("title");
const nameText = document.getElementById("scene-name");
const message = document.getElementById("scene-message");
// How long the name of a new scene stays, also when nobody moves.
const NEW_SECONDS = 8;
const FADE_MS = 700;

let shownKey = "";
let shownView = null;
let saidKey = "";
let newTimer = null;

const getKey = (view) => `${view.id} ${getPlaceKey(place.latitude, place.longitude)}`;

// The scene that shows and its place as one text, for a screen reader, or null when no painting shows.
export function getShownSceneText() {
  return shownView === null ? null : getSceneText(shownView, place.name);
}

// Tells a screen reader which scene comes. steps: "Scene 2 of 6: " after a press on an arrow, which comes before the picture.
export function saySceneOnce(view, steps = "") {
  if (getKey(view) === saidKey) {
    return;
  }
  saidKey = getKey(view);
  message.textContent = steps + getSceneText(view, place.name);
}

// Runs with each frame (see frame-loop.js). view: the painted view that shows now, or null for the globe and a drawn scene.
export function showSceneName(view) {
  const key = view === null ? "" : getKey(view);
  if (key === shownKey) {
    return;
  }
  shownKey = key;
  shownView = view;
  title.classList.toggle("has-scene", view !== null);
  if (view === null) {
    return;
  }
  nameText.textContent = getSceneLine(view);
  saySceneOnce(view);
  if (!prefersLessMotion()) {
    nameText.animate([{ opacity: 0 }, {}], { duration: FADE_MS, easing: "ease-out" });
  }
  title.classList.add("is-new-scene");
  clearTimeout(newTimer);
  newTimer = setTimeout(() => title.classList.remove("is-new-scene"), NEW_SECONDS * 1000);
}
