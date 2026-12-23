// The Scene row of the menu: small pictures in one strip, in 3 groups: the scenes of the place, the other cities that have
// paintings, and the other landscapes. A click shows the scene or goes to the city, from the globe too. The words over the strip
// go to its groups. The wheel, a finger and the arrow keys move it too (see getSceneChoices in painted/painted-scenes.js).

import { CITIES, getCityAt } from "../../painted/cities/cities.js";
import { chooseScene, dropChosenScene, getSceneChoices } from "../../painted/painted-scenes.js";
import { keepTrying } from "../../core/retry-wait.js";
import { place } from "../../place/place.js";
import { START_CITIES } from "../../place/start-city.js";
import { isGlobeChosen, setGlobeShown, zoomGlobeTo } from "../../world/globe/globe.js";
import { prefersLessMotion } from "../../core/device.js";
import { pickCity } from "../city-search.js";
import { saySceneOnce } from "../scene-name.js";

const row = document.getElementById("scene-row");
const strip = document.getElementById("scene-strip");
// In the order of the strip.
const groupButtons = [...row.querySelectorAll("[data-group]")];
const PICTURES = import.meta.glob("../../painted/views/*/small.webp", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});
const PICTURE_WIDTH = 96;
// The first wait after a small picture did not load. Then twice as long each time.
const FIRST_RETRY_SECONDS = 4;
// Under a small picture is room for a word or two.
const SHORT_NAMES = {
  akerselva: "Vøyenfallene",
  bjorvika: "The Opera",
  ekeberg: "Ekeberg",
  thames: "The Thames",
};

// The pictures in the strip now, as one text.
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

function goToCity(city) {
  zoomGlobeTo(city.latitude, city.longitude, () => {
    dropChosenScene();
    pickCity(city);
  });
  showSceneRow();
}

// The cities with paintings, without the one that shows. Each has the picture of its first scene.
function getOtherCities() {
  const cityNow = getCityAt(place);
  return CITIES.filter((city) => city !== cityNow).map(({ name, views }) => ({
    id: name,
    group: "cities",
    pictureId: views[0].view.id,
    name,
    pick: () => goToCity(START_CITIES.find((city) => city.name === name)),
  }));
}

function getSceneItems(scenes, group) {
  return scenes.map((scene) => ({
    id: scene.view.id,
    group,
    pictureId: scene.view.id,
    name: getShortName(scene.view),
    pick: () => pickScene(scene),
  }));
}

// Until it loads, and as long as it is in the strip.
function loadPicture(picture, address) {
  const load = () =>
    new Promise((resolve, reject) => {
      picture.onload = resolve;
      picture.onerror = () => reject(new Error("A small picture did not load."));
      picture.src = address;
    });
  keepTrying(load, {
    firstSeconds: FIRST_RETRY_SECONDS,
    canGoOn: () => picture.isConnected,
  }).catch(() => {});
}

function makePictureButton({ id, group, pictureId, name, pick }) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.scene = id;
  button.dataset.of = group;
  const picture = document.createElement("img");
  loadPicture(picture, PICTURES[`../../painted/views/${pictureId}/small.webp`]);
  picture.alt = "";
  picture.width = PICTURE_WIDTH;
  picture.height = 54;
  picture.draggable = false;
  const text = document.createElement("span");
  text.textContent = name;
  button.append(picture, text);
  button.addEventListener("click", pick);
  return button;
}

const getFirstOf = (group) => strip.querySelector(`[data-of="${group}"]`);

function moveStripTo(left, isAtOnce = false) {
  strip.scrollTo({ left, behavior: isAtOnce || prefersLessMotion() ? "instant" : "smooth" });
}

// The room before the first picture.
const getStripEdge = () => strip.firstElementChild.offsetLeft;

// The first picture of a group goes to the left end. Another one keeps the picture before it in view.
function moveTo(button, isAtOnce) {
  const isFirst = button.classList.contains("is-first");
  const leftmost = isFirst ? button : button.previousElementSibling;
  moveStripTo(leftmost.offsetLeft - getStripEdge(), isAtOnce);
}

// Lights the word of the group at the left end of the strip, and fades the ends that go on.
function showStripPlace() {
  const at = strip.scrollLeft + getStripEdge() + PICTURE_WIDTH / 2;
  const shown = groupButtons.findLast(({ dataset }) => getFirstOf(dataset.group)?.offsetLeft <= at);
  groupButtons.forEach((button) => button.setAttribute("aria-pressed", String(button === shown)));
  strip.classList.toggle("goes-on-left", strip.scrollLeft > 1);
  strip.classList.toggle(
    "goes-on-right",
    strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1,
  );
}

function fillStrip(items) {
  const key = items.map(({ id, group }) => `${group} ${id}`).join();
  if (key === shownKey) {
    return;
  }
  // The city that was clicked is gone from the strip, and the focus must not go with it.
  const hadFocus = strip.contains(document.activeElement);
  shownKey = key;
  seenId = null;
  strip.replaceChildren(...items.map(makePictureButton));
  groupButtons.forEach(({ dataset }) => getFirstOf(dataset.group)?.classList.add("is-first"));
  setTabStop(strip.firstElementChild);
  if (hadFocus) {
    strip.firstElementChild.focus({ preventScroll: true });
  }
}

// Tab stops once at the strip, at the scene that shows or at the picture the arrow keys went to.
function setTabStop(button) {
  for (const other of strip.children) {
    other.tabIndex = other === button ? 0 : -1;
  }
}

// Runs 5 times a second while the menu is open (see menu.js).
export function showSceneRow() {
  const choices = getSceneChoices();
  row.hidden = choices === null;
  if (choices === null) {
    return;
  }
  const { own, lands, view, isComing } = choices;
  const [ownButton] = groupButtons;
  const placeName = place.name.split(",")[0];
  if (ownButton.textContent !== placeName) {
    ownButton.textContent = placeName;
  }
  fillStrip([...getSceneItems(own, "own"), ...getOtherCities(), ...getSceneItems(lands, "lands")]);
  for (const button of strip.children) {
    const isShown = button.dataset.scene === view.id;
    button.setAttribute("aria-pressed", String(isShown));
    button.classList.toggle("is-coming", isShown && isComing);
  }
  const shown = strip.querySelector(`[data-scene="${view.id}"]`);
  if (shown !== null && seenId !== view.id && strip.clientWidth > 0) {
    moveTo(shown, seenId === null);
    setTabStop(shown);
    seenId = view.id;
  }
  showStripPlace();
}

// A mouse wheel moves the strip to the side.
function handleWheel(event) {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || event.ctrlKey) {
    return;
  }
  event.preventDefault();
  strip.scrollLeft += event.deltaY;
}

// Left and Right go to the picture beside, Home and End to the ends.
function handleKey(event) {
  const buttons = [...strip.children];
  const index = buttons.indexOf(event.target.closest("button"));
  const next = {
    ArrowLeft: buttons[index - 1] ?? buttons.at(-1),
    ArrowRight: buttons[index + 1] ?? buttons[0],
    Home: buttons[0],
    End: buttons.at(-1),
  }[event.key];
  if (next === undefined || event.ctrlKey || event.altKey || event.metaKey) {
    return;
  }
  event.preventDefault();
  setTabStop(next);
  next.focus({ preventScroll: true });
  moveTo(next);
}

export function startSceneRow() {
  groupButtons.forEach((button) => {
    button.addEventListener("click", () => moveTo(getFirstOf(button.dataset.group)));
  });
  strip.addEventListener("scroll", showStripPlace, { passive: true });
  strip.addEventListener("wheel", handleWheel, { passive: false });
  strip.addEventListener("keydown", handleKey);
}
