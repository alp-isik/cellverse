// The Scene row of the menu: small pictures of the scenes of the place, and after them of the other landscapes, in one strip. A
// click shows the scene, from the globe too. Two words over the strip go to each half (see getSceneChoices in
// painted/painted-scenes.js).

import { chooseScene, getSceneChoices } from "../../painted/painted-scenes.js";
import { place } from "../../place/place.js";
import { isGlobeChosen, setGlobeShown } from "../../world/globe/globe.js";
import { prefersLessMotion } from "../../core/device.js";
import { saySceneOnce } from "../scene-name.js";

const row = document.getElementById("scene-row");
const strip = document.getElementById("scene-strip");
const ownGroup = row.querySelector('[data-group="own"]');
const landsGroup = row.querySelector('[data-group="lands"]');
const PICTURES = import.meta.glob("../../painted/views/*/small.webp", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});
// Under a small picture is room for a word or two.
const SHORT_NAMES = {
  akerselva: "Vøyenfallene",
  bjorvika: "The Opera",
  ekeberg: "Ekeberg",
  thames: "The Thames",
};

// The scenes in the strip now, and their ids as one text.
let shownScenes = [];
let shownKey = "";
// The scene the strip moved to last, so it does not run away from the hand of the visitor.
let seenId = null;

// "A fjord" is "Fjord" here.
function getShortName({ id, name }) {
  const short = SHORT_NAMES[id] ?? name.replace(/^An? /, "");
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function pickScene(scene) {
  chooseScene(scene);
  saySceneOnce(scene.view);
  if (isGlobeChosen()) {
    setGlobeShown(false);
  }
  showSceneRow();
}

function makeSceneButton(scene) {
  const { id } = scene.view;
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.scene = id;
  const picture = document.createElement("img");
  picture.src = PICTURES[`../../painted/views/${id}/small.webp`];
  picture.alt = "";
  picture.width = 96;
  picture.height = 54;
  picture.draggable = false;
  const name = document.createElement("span");
  name.textContent = getShortName(scene.view);
  button.append(picture, name);
  button.addEventListener("click", () => pickScene(scene));
  return button;
}

function moveStripTo(element, behavior) {
  const left = element.offsetLeft - strip.clientWidth / 2 + element.offsetWidth / 2;
  strip.scrollTo({ left, behavior: prefersLessMotion() ? "instant" : behavior });
}

function goToGroup(scene) {
  const button = strip.querySelector(`[data-scene="${scene.view.id}"]`);
  strip.scrollTo({
    left: button.offsetLeft - strip.firstElementChild.offsetLeft,
    behavior: prefersLessMotion() ? "instant" : "smooth",
  });
}

// Lights the word of the half that shows in the strip.
function showGroup() {
  const firstLand = strip.querySelector(".first-land");
  const isAtLands =
    firstLand !== null && strip.scrollLeft + strip.clientWidth / 3 >= firstLand.offsetLeft;
  ownGroup.setAttribute("aria-pressed", String(!isAtLands));
  landsGroup.setAttribute("aria-pressed", String(isAtLands));
}

// Runs 5 times a second while the menu is open (see menu.js).
export function showSceneRow() {
  const choices = getSceneChoices();
  row.hidden = choices === null;
  if (choices === null) {
    return;
  }
  const { own, lands, view, isComing } = choices;
  const placeName = place.name.split(",")[0];
  if (ownGroup.textContent !== placeName) {
    ownGroup.textContent = placeName;
  }
  const key = [...own, { view: { id: "/" } }, ...lands].map((scene) => scene.view.id).join();
  if (key !== shownKey) {
    shownKey = key;
    seenId = null;
    shownScenes = [...own, ...lands];
    strip.replaceChildren(...shownScenes.map(makeSceneButton));
    strip.children[own.length]?.classList.add("first-land");
  }
  for (const button of strip.children) {
    const isShown = button.dataset.scene === view.id;
    button.setAttribute("aria-pressed", String(isShown));
    button.classList.toggle("is-coming", isShown && isComing);
  }
  const shown = strip.querySelector(`[data-scene="${view.id}"]`);
  if (shown !== null && seenId !== view.id && strip.clientWidth > 0) {
    moveStripTo(shown, seenId === null ? "instant" : "smooth");
    seenId = view.id;
  }
  showGroup();
}

// A mouse wheel moves the strip to the side.
function handleWheel(event) {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || event.ctrlKey) {
    return;
  }
  event.preventDefault();
  strip.scrollLeft += event.deltaY;
}

export function startSceneRow() {
  ownGroup.addEventListener("click", () => goToGroup(getSceneChoices().own[0]));
  landsGroup.addEventListener("click", () => goToGroup(getSceneChoices().lands[0]));
  strip.addEventListener("scroll", showGroup, { passive: true });
  strip.addEventListener("wheel", handleWheel, { passive: false });
}
