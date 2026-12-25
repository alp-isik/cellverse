// The start: it puts the parts together. The address says what shows: "#rovaniemi-napapiiri" is a camera, and no name is the globe.
// So the buttons of the browser and a shared link work as on any page.
import { createCameraView } from "./cameras/camera-view.js";
import { loadCameras } from "./cameras/cameras.js";
import { getFullPicture, getSmallPicture } from "./data/camera-pictures.js";
import { createCameraDots } from "./globe/camera-dots.js";
import { createEarth } from "./globe/earth.js";
import { getFirstView } from "./globe/first-view.js";
import { createGlobe } from "./globe/globe.js";
import { addHands } from "./globe/hands.js";
import { createPlus } from "./globe/plus.js";
import { createSpace } from "./globe/space.js";
import { createNames } from "./places/names.js";
import { loadPlaces } from "./places/places.js";
import { showCloudDay } from "./screen/credits.js";
import { getLabelBox } from "./screen/place-label.js";
import { createPointing } from "./screen/pointing.js";
import { followFixedBoxes } from "./screen/fixed-boxes.js";
import { createTour } from "./screen/tour.js";
import { showNote, updateWords } from "./screen/words.js";

// From so near, the globe has room for the names of small places too.
const NEAR_DISTANCE = 3;
const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
// How the globe goes to a camera. headMs: how long the globe shows before the picture may cover it.
const FROM_CLICK = { headMs: 120, flightMs: 900 };
const FROM_FAR = { headMs: 1100, flightMs: 1700 };
const AT_ONCE = { headMs: 0, flightMs: 0 };

const canvas = document.getElementById("globe");
const randomButton = document.getElementById("random");
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
const isCalm = () => calmMotion.matches;

// What has loaded so far. The globe works before the lists are here.
const lists = { cameras: null, places: null, dots: null };

const globe = createGlobe(canvas, getFirstView(new Date(), location.search));
const earth = createEarth(globe);
const space = createSpace(globe, earth.uniforms.uSun);
const cameraView = createCameraView(globe, isCalm);
const pointing = createPointing(globe, {
  getLists: () => lists,
  plus: createPlus(globe),
  openCamera: (camera) => goTo(camera, FROM_CLICK),
  isCalm,
});
const tour = createTour(document.getElementById("tour"), goToNextOfTour);
addHands(canvas, globe, pointing, isCalm);

// ---------- Where we are ----------

let howToGo = AT_ONCE;
let isTourStep = false;

function followAddress() {
  if (!isTourStep) {
    tour.stop();
  }
  isTourStep = false;
  const id = decodeURIComponent(location.hash.slice(1));
  const camera = lists.cameras.findByAddress(id);
  if (camera !== null) {
    pointing.leave();
    cameraView.open(camera, howToGo);
  } else {
    cameraView.close();
    showNote(id === "" ? "" : "There is no camera at this address.");
  }
  howToGo = FROM_CLICK;
}

function goTo(camera, how) {
  howToGo = how;
  location.hash = camera.id;
}

// ---------- The next camera, loaded before it is needed ----------

let next = null;

function chooseNext() {
  next = lists.cameras.getNextGood(new Date());
  getSmallPicture(next).catch(() => {});
}

function loadNextFully() {
  if (next !== null) {
    getFullPicture(next).catch(() => {});
  }
}

function goToRandom() {
  if (next !== null) {
    const camera = next;
    goTo(camera, FROM_FAR);
    chooseNext();
  }
}

// The whole tour is one step in the history, so Back leaves it with one press.
function goToNextOfTour() {
  if (next === null) {
    return;
  }
  isTourStep = true;
  howToGo = FROM_FAR;
  if (cameraView.getCamera() === null) {
    location.hash = next.id;
  } else {
    history.replaceState(null, "", `#${next.id}`);
    followAddress();
  }
  chooseNext();
  loadNextFully();
}

randomButton.addEventListener("click", goToRandom);
randomButton.addEventListener("pointerenter", loadNextFully);
randomButton.addEventListener("focus", loadNextFully);

addEventListener("pointerdown", cameraView.skip);
addEventListener("keydown", (event) => {
  cameraView.skip();
  if (event.key === "Escape" && cameraView.getCamera() !== null) {
    location.hash = "";
  }
});

// ---------- Small places, for who comes close ----------

let isSmallAsked = false;

globe.onFrame(() => {
  const isNear = cameraView.getCamera() === null && globe.view.distance < NEAR_DISTANCE;
  if (isNear && !isSmallAsked && lists.places !== null) {
    isSmallAsked = true;
    lists.places.addSmall().then(globe.requestDraw);
  }
});

// ---------- The time ----------

function setTime() {
  const now = new Date();
  earth.setTime(now);
  space.setTime(now);
}

setTime();
setInterval(setTime, MINUTE_MS);
setInterval(() => {
  updateWords();
  cameraView.renew();
}, SECOND_MS);

// ---------- What loads, in the order that a visitor needs it ----------

async function startCameras() {
  lists.cameras = await loadCameras();
  const color = getComputedStyle(canvas).getPropertyValue("--camera-dot");
  lists.dots = createCameraDots(globe, lists.cameras.points, color);
  followAddress();
  addEventListener("hashchange", followAddress);
}

async function startPlaces() {
  lists.places = await loadPlaces();
  await document.fonts.ready;
  const getFixedBoxes = followFixedBoxes(document.querySelectorAll("#words, #controls, .credits"));
  createNames(document.getElementById("names"), globe, lists.places, () =>
    [...getFixedBoxes(), getLabelBox()].filter((box) => box !== null),
  );
}

const hasCamera = location.hash.length > 1;
if (hasCamera) {
  await startCameras();
}
await earth.showFirst();
performance.mark("globe-first");
await Promise.all([hasCamera || startCameras(), startPlaces(), earth.showFine()]);
performance.mark("globe-fine");
chooseNext();
// Without the clouds of NASA the clean Earth stays.
earth.showClouds().then(showCloudDay, () => {});
