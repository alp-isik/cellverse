// The Globe view: the whole Earth from space, in place of the scene. It shows the real land and sea
// (see world-map.js), the line between day and night for the page time, city lights on the night side
// (see city-lights.js), and a dot on the shown place. The clock moves into the place card (see
// ui/home-button.js), and the big cities get buttons (see ui/globe-city-buttons.js). Key G and the Globe
// and Scene tabs of the panel turn it on and off, ?globe in the address opens it, and so does a first visit. A
// drag or Shift and the arrow keys turn the globe. After a drag it spins on and slows down. The camera
// stays still against the sun, so the Earth turns under it with the page time, like the real Earth: the
// line between day and night stays in place, and the land moves. A click on a city zooms into it, and
// its scene fades in (zoomGlobeTo). The way out of the scene is the same way backward (see
// globe-transition.js).

import { canvas, getCoverScale } from "../drawing/canvas.js";
import { pseudoRandom, toRadians } from "../../core/math.js";
import { getCurrentHour, getPageTime } from "../../core/time.js";
import { getTestValue, setTestValue } from "../../core/test-values.js";
import { prefersLessMotion } from "../../core/device.js";
import { getPlaceSunTimes } from "../sky/sun.js";
import { hasSavedPlace, place } from "../../place/place.js";
import { CITY_LIGHTS } from "./city-lights.js";
import {
  TRANSITION_END_SECONDS,
  getGlobeOpacity,
  getSinkSteps,
  getZoomScale,
  getZoomSlide,
  stepTimeline,
} from "./globe-transition.js";
import {
  FIRST_LAND,
  HEIGHT_STEP_M,
  LAKE,
  SEA,
  getMapIndex,
  getWorldMapCells,
} from "./world-map.js";
import {
  getSunPoint,
  getSunShare,
  getViewLongitude,
  makeViewTable,
  projectToScreen,
  unprojectFromCenter,
  wrapLongitude,
} from "./globe-math.js";

// The place shows this many degrees above the middle of the disc, so a place in the north still shows
// a wide part of the Earth, with the equator near the middle.
const PLACE_ABOVE_MIDDLE_DEGREES = 35;
// The largest disc, in canvas pixels, and the room it keeps from the edges of the part of the canvas
// that shows (the canvas covers the window, so a tall window shows only its middle).
const MAX_RADIUS = 150;
const EDGE_ROOM = 14;
const STAR_COUNT = 160;
// The day side fades into the night side over this much of the sun's height (as a sine: 0.1 is about
// 6 degrees), in LIGHT_STEPS steps, so the line between them stays pixel art.
const TWILIGHT_SHARE = 0.1;
const LIGHT_STEPS = 6;
// City lights come on when the sun is this far under the horizon (as a sine), and are full past it by
// LIGHTS_FADE_SHARE.
const LIGHTS_ON_SHARE = -0.03;
const LIGHTS_FADE_SHARE = 0.08;
// How bright a light is follows the number of people on its pixel, on a log scale: the smallest
// places in the list (50,000 people) get DIMMEST_LIGHT, and FULL_LIGHT_THOUSANDS or more the full
// light. So many small towns stay faint dots, and the big cities stand out. A pixel with
// GLOW_THOUSANDS or more also gets a glow around it.
const DIMMEST_LIGHT = 0.3;
const DIMMEST_LIGHT_THOUSANDS = 50;
const FULL_LIGHT_THOUSANDS = 2000;
const GLOW_THOUSANDS = 8000;
// From this zoom scale on, the picture is worked out in blocks of 2 x 2 pixels (see getViewTable).
const BLOCK_FROM_SCALE = 2;
// After a drag, the globe spins on at the speed of the drag, and the speed falls by about two thirds
// in each SPIN_SLOW_DOWN_SECONDS, so it stops in about 1.5 seconds. A drag that stood still for
// SPIN_HOLD_SECONDS before the release does not spin.
const SPIN_SLOW_DOWN_SECONDS = 0.35;
const SPIN_STOP_DEGREES_PER_SECOND = 0.5;
const SPIN_HOLD_SECONDS = 0.1;
// The longest time step of a turn, so a tab that was in the background does not jump.
const MAX_TURN_STEP_SECONDS = 0.1;
// On the way in, the globe waits at most this long for the facts of a new place (see drawFrame in
// frame-loop.js). Then the zoom starts also without them.
const WAIT_FOR_SCENE_MS = 1000;

// prettier-ignore
const COLORS = {
  space: [5, 6, 14],
  sea: [30, 72, 132],
  lake: [56, 112, 168],
  lowLand: [76, 122, 60],
  midLand: [112, 126, 70],
  highLand: [128, 106, 78],
  mountain: [150, 142, 132],
  ice: [228, 236, 244],
  nightSea: [7, 12, 28],
  nightLand: [26, 30, 36],
  nightIce: [46, 52, 66],
  twilight: [232, 128, 70],
  cityLight: [255, 206, 120],
  cityGlow: [170, 104, 48],
  dayAir: [118, 176, 250],
  nightAir: [22, 30, 70],
  placeDot: [236, 64, 52],
  placeRing: [255, 255, 255],
};

// True on a first visit: no place saved in the browser, and an address with no test values. It opens
// on the globe, turned to the visitor's time zone, so the visitor can pick a place. The tools and the
// tests always have a value in the address, so they open on the scene.
function isFirstVisit() {
  if (window.location.search === "" && !hasSavedPlace()) {
    return true;
  }
  return false;
}

let isShown = getTestValue("globe") !== null || isFirstVisit();
// How far the middle of the view is east of the point under the sun, in degrees. The camera stays
// still against the sun, so the view turns with the page time (see getViewLongitude). A drag, the spin
// after it and Shift with the arrow keys add to it.
let degreesFromSun = 0;
let tiltDegrees = 0;
// The longitude the next drawing puts in the middle of the view, or null: a new place, or the time
// zone on a first visit.
let aimLongitude = null;
// The place the turn is for. A new place turns the view back to it, so its dot shows.
let turnPlaceKey = "";
// The spin after a drag, in degrees of longitude per second to the east (0: no spin), and the speed of
// the drag, worked out from its last move.
let spinDegreesPerSecond = 0;
let dragDegreesPerSecond = 0;
let lastDragMs = 0;
// The time of the last step of the spin (null: no step yet).
let lastSpinMs = null;
// The way between the globe and the scene (see globe-transition.js), or null: { seconds, direction,
// latitude, longitude, waitEndMs, lastMs }. seconds is the point of the timeline, direction is 1 on the
// way in to the scene and -1 on the way out to the globe, latitude and longitude are the zoom point,
// waitEndMs is the latest time the way in waits at its start for the scene of the place (null when it
// does not wait), and lastMs is the time of the last step (null before the first frame).
let transition = null;
// The view of the last drawing, for the buttons of the cities (getGlobeSpot).
let lastView = null;

let viewTable = null;
let viewTableKey = "";
let imageData = null;
let spaceBytes = null;
// A canvas for the globe picture while it fades over the scene (see drawPictureOver).
let fadeCanvas = null;
// What the last globe picture shows. While it stays the same, the picture is not worked out again.
let pictureKey = "";

// How much of the screen picture is the globe now: 1 is only the globe, 0 only the scene, and a share
// between them while one fades over the other.
export function getGlobeShareOnScreen() {
  if (transition !== null) {
    return getGlobeOpacity(transition.seconds);
  }
  return isShown ? 1 : 0;
}

// True while the globe is the main picture on the screen: on the way in until the scene has faded in
// half way, and on the way out from the point where the globe has faded in half way.
export function isGlobeShown() {
  if (getGlobeShareOnScreen() >= 0.5) {
    return true;
  }
  return false;
}

// True when the visitor picked the Globe view. It changes at the press, before the way to the
// picked view has run.
export function isGlobeChosen() {
  return isShown;
}

// While the globe shows, the clock is in the place card, and a drag with a finger turns the
// globe instead of moving the page (see styles.css).
function showGlobeClass() {
  document.documentElement.classList.toggle("globe-shown", isGlobeShown());
}

// The visitor's pick. ?globe in the address follows, so a reload keeps it.
function pickGlobe(shown) {
  isShown = shown;
  if (shown) {
    setTestValue("globe", "");
  } else if (getTestValue("globe") !== null) {
    setTestValue("globe", null);
  }
}

// The Globe and Scene tabs and the keys G and S (see ui/panel/panel.js): show the globe or the scene. The way out rises
// from the scene and zooms out of the place (riseToGlobe). The way in zooms into the place, or into
// the middle of the view when the place is on the far side (zoomGlobeTo). A press while a way runs
// turns it back from where it is.
export function setGlobeShown(shown) {
  if (shown === isShown) {
    return;
  }
  if (shown) {
    riseToGlobe();
    return;
  }
  const point = getZoomPointForPlace();
  zoomGlobeTo(point.latitude, point.longitude);
}

// A pointer takes hold of the globe (see ui/globe-drag.js): a spin stops.
export function holdGlobe() {
  spinDegreesPerSecond = 0;
  dragDegreesPerSecond = 0;
}

// The pointer lets go: the globe spins on at the speed of the drag, unless the drag stood still just
// before, or the visitor asked for less motion.
export function releaseGlobe() {
  if (prefersLessMotion() || performance.now() - lastDragMs > SPIN_HOLD_SECONDS * 1000) {
    return;
  }
  spinDegreesPerSecond = dragDegreesPerSecond;
}

// Turns the globe by a drag of this many screen pixels. The land follows the pointer, so a drag to the
// right shows more of the west. It also keeps the speed of the drag, for the spin after it.
export function turnGlobeBy(screenPixelsRight, screenPixelsDown) {
  const degreesPerPixel = 180 / Math.PI / getGlobeRadius() / getCoverScale();
  const degreesEast = -screenPixelsRight * degreesPerPixel;
  turnViewBy(degreesEast, screenPixelsDown * degreesPerPixel);
  const now = performance.now();
  const seconds = (now - lastDragMs) / 1000;
  if (seconds > 0) {
    dragDegreesPerSecond = degreesEast / seconds;
  }
  lastDragMs = now;
}

// Moves the middle of the view this many degrees to the east and to the north (see the keys in
// panel.js). A spin stops.
export function turnViewBy(degreesEast, degreesNorth) {
  spinDegreesPerSecond = 0;
  degreesFromSun = wrapLongitude(degreesFromSun + degreesEast);
  // The tilt stops at a pole, so a turn back moves the globe at once.
  const placeTilt = place.latitude - PLACE_ABOVE_MIDDLE_DEGREES;
  const tilt = tiltDegrees + degreesNorth;
  tiltDegrees = Math.min(90 - placeTilt, Math.max(-90 - placeTilt, tilt));
}

// How many canvas pixels show on the screen each way. A window with another shape than the canvas
// shows only its middle (see getCoverScale).
function getShownCanvasSize() {
  const scale = getCoverScale();
  return { width: window.innerWidth / scale, height: window.innerHeight / scale };
}

// The radius of the disc without a zoom, in canvas pixels.
export function getGlobeRadius() {
  const shown = getShownCanvasSize();
  return Math.max(
    20,
    Math.min(MAX_RADIUS, Math.floor(Math.min(shown.width, shown.height) / 2) - EDGE_ROOM),
  );
}

function getPlaceKey() {
  return place.latitude + " " + place.longitude;
}

// On a first visit the place is not known yet, so the globe turns to the visitor's time zone: the
// longitude where the sun is highest at 12:00 of that zone, 15 degrees for each hour away from UTC.
function turnToTimeZone() {
  turnPlaceKey = getPlaceKey();
  aimLongitude = -new Date().getTimezoneOffset() / 4;
}

// Turns the view to the shown place: the place shows PLACE_ABOVE_MIDDLE_DEGREES above the middle, and
// the spin after a drag stops. A jump in time (Now, a time of day) calls it too, so a jump to
// the night does not leave the place on the far side. An hour step does not: there the land moves.
export function turnToPlace() {
  turnPlaceKey = getPlaceKey();
  aimLongitude = place.longitude;
  tiltDegrees = 0;
  spinDegreesPerSecond = 0;
}

// A new place turns the view back to it, so its dot shows.
function turnToNewPlace() {
  if (getPlaceKey() !== turnPlaceKey) {
    turnToPlace();
  }
}

// Zooms into a point of the Earth, and the scene fades in there. Every way into a place from the globe
// uses it (see globe-transition.js). pickPlace runs at once, so the place card shows the new place and
// the dot moves to it while the globe stands still. The way in waits at its start until the scene of
// the place is drawn once (see drawFrame in frame-loop.js). With less motion (prefers-reduced-motion), or
// when the globe does not show (the browser can give the location after the visitor left the globe),
// the scene shows at once.
export function zoomGlobeTo(latitude, longitude, pickPlace = () => {}) {
  spinDegreesPerSecond = 0;
  // On the way out, the way turns back in from where it is. A way in that runs already keeps its
  // own place.
  if (transition !== null) {
    pickGlobe(false);
    if (transition.direction < 0) {
      transition.direction = 1;
      pickPlaceKeepingView(pickPlace);
    }
    return;
  }
  if (prefersLessMotion() || !isGlobeShown()) {
    pickPlace();
    pickGlobe(false);
    showGlobeClass();
    return;
  }
  turnToNewPlace();
  pickGlobe(false);
  pickPlaceKeepingView(pickPlace);
  transition = {
    seconds: 0,
    direction: 1,
    latitude,
    longitude,
    waitEndMs: performance.now() + WAIT_FOR_SCENE_MS,
    lastMs: null,
  };
}

// The way out of the scene: the camera rises to the sky, the globe fades in, zoomed into the place,
// and it zooms out. The view turns to the place first, so the zoom ends on the globe with the place in
// view. With less motion, the globe is picked at once.
function riseToGlobe() {
  spinDegreesPerSecond = 0;
  pickGlobe(true);
  if (transition !== null) {
    transition.direction = -1;
    transition.waitEndMs = null;
    return;
  }
  if (prefersLessMotion()) {
    showGlobeClass();
    return;
  }
  turnToPlace();
  transition = {
    seconds: TRANSITION_END_SECONDS,
    direction: -1,
    latitude: place.latitude,
    longitude: place.longitude,
    waitEndMs: null,
    lastMs: null,
  };
}

// The point that key G zooms into: the shown place, or the middle of the view when the place is on
// the far side of the Earth (a zoom into a point the viewer cannot see would look wrong).
function getZoomPointForPlace() {
  if (lastView === null || projectToScreen(place.latitude, place.longitude, lastView).isFront) {
    return { latitude: place.latitude, longitude: place.longitude };
  }
  return { latitude: lastView.centerLatitude, longitude: lastView.centerLongitude };
}

// Runs pickPlace, which picks the place of the way in, and keeps the view where it is, so the globe
// does not jump or turn to the new place. The middle of the view follows the place (see getView), so
// the tilt takes up the change. The sun point comes from the solar noon of the place, so it can move
// a little with the place: the turn from the sun takes that up.
function pickPlaceKeepingView(pickPlace) {
  const now = getPageTime();
  const centerLatitude = place.latitude - PLACE_ABOVE_MIDDLE_DEGREES + tiltDegrees;
  const centerLongitude = getViewLongitude(getRoundedSunPoint(now), degreesFromSun);
  pickPlace();
  tiltDegrees = centerLatitude - (place.latitude - PLACE_ABOVE_MIDDLE_DEGREES);
  degreesFromSun = wrapLongitude(centerLongitude - getRoundedSunPoint(now).longitude);
  turnPlaceKey = getPlaceKey();
}

// True while the way in waits at its start, on the still globe, for the scene of the new place (see
// drawFrame in frame-loop.js).
export function isGlobeWaitingForScene() {
  if (transition !== null && transition.waitEndMs !== null) {
    return true;
  }
  return false;
}

// True when the way in has waited WAIT_FOR_SCENE_MS: then it starts also without the facts of the place.
export function isGlobeWaitOver() {
  if (performance.now() >= transition.waitEndMs) {
    return true;
  }
  return false;
}

// The scene of the new place is drawn once: the zoom starts. Its first step counts from now, not from
// before that long drawing, so the zoom does not jump.
export function startGlobeZoom() {
  transition.waitEndMs = null;
  transition.lastMs = performance.now();
}

// Moves the way between the globe and the scene for this frame (see drawFrame in frame-loop.js). While the
// way in waits for the scene, it stays at its start. With less motion, it jumps to its end. The place
// card follows the picture (showGlobeClass).
export function updateGlobeTransition() {
  if (transition === null) {
    return;
  }
  if (transition.waitEndMs !== null) {
    showGlobeClass();
    return;
  }
  const nowMs = performance.now();
  if (prefersLessMotion()) {
    transition.seconds = transition.direction > 0 ? TRANSITION_END_SECONDS : 0;
  } else {
    const elapsedSeconds = transition.lastMs === null ? 0 : (nowMs - transition.lastMs) / 1000;
    transition.seconds = stepTimeline(transition.seconds, transition.direction, elapsedSeconds);
  }
  transition.lastMs = nowMs;
  const isAtEnd =
    transition.direction > 0
      ? transition.seconds >= TRANSITION_END_SECONDS
      : transition.seconds <= 0;
  if (isAtEnd) {
    transition = null;
  }
  showGlobeClass();
}

// The screenshot tool holds the way in at this point of its timeline, zoomed into the shown place (see
// tools/screenshots/after-load.js). The real seconds are frozen there, so it stays.
export function holdGlobeTransitionAt(seconds) {
  turnToPlace();
  transition = {
    seconds: seconds,
    direction: 1,
    latitude: place.latitude,
    longitude: place.longitude,
    waitEndMs: null,
    lastMs: null,
  };
}

// True while the globe zooms in or out, on the way between the globe and the scene, and while the way
// in waits at its start.
export function isGlobeZooming() {
  return transition !== null;
}

// How many grid steps the camera of the scene looks above the normal view now: more than 0 only on the
// way between the globe and the scene.
export function getCameraTiltSteps() {
  if (transition === null) {
    return 0;
  }
  return getSinkSteps(transition.seconds);
}

// True while the view moves on its own fast enough to need more frames: the way between the globe and
// the scene, or a spin.
export function isGlobeMoving() {
  if (transition !== null || spinDegreesPerSecond !== 0) {
    return true;
  }
  return false;
}

// The spin after a drag, which slows down. It moves the view on top of the turn with the time. It runs
// on performance.now, which the screenshot tool freezes, so there the globe stands still.
function spinAfterDrag() {
  const now = performance.now();
  const seconds =
    lastSpinMs === null ? 0 : Math.min(MAX_TURN_STEP_SECONDS, (now - lastSpinMs) / 1000);
  lastSpinMs = now;
  if (spinDegreesPerSecond === 0) {
    return;
  }
  degreesFromSun = wrapLongitude(degreesFromSun + spinDegreesPerSecond * seconds);
  spinDegreesPerSecond *= Math.exp(-seconds / SPIN_SLOW_DOWN_SECONDS);
  if (Math.abs(spinDegreesPerSecond) < SPIN_STOP_DEGREES_PER_SECOND) {
    spinDegreesPerSecond = 0;
  }
}

// The view while it zooms: the zoom point slides to the middle of the canvas, and the disc grows
// around it (see globe-transition.js).
function getZoomedView(view, seconds) {
  const slide = getZoomSlide(seconds);
  const scale = getZoomScale(seconds);
  const spot = projectToScreen(transition.latitude, transition.longitude, view);
  const spotX = spot.x + (view.centerX - spot.x) * slide;
  const spotY = spot.y + (view.centerY - spot.y) * slide;
  return {
    ...view,
    radius: view.radius * scale,
    centerX: spotX - (spot.x - view.centerX) * scale,
    centerY: spotY - (spot.y - view.centerY) * scale,
  };
}

// The view for the sun point: still against the sun, turned by the drag, and zoomed on the way between
// the globe and the scene. A new place turns the view back to it, but not while the way runs: the way
// in picks the place at its start, and keeps the view (see pickPlaceKeepingView).
function getView(sunPoint) {
  if (transition === null) {
    turnToNewPlace();
  }
  if (aimLongitude !== null) {
    degreesFromSun = wrapLongitude(aimLongitude - sunPoint.longitude);
    aimLongitude = null;
  }
  const view = {
    centerLatitude: place.latitude - PLACE_ABOVE_MIDDLE_DEGREES + tiltDegrees,
    centerLongitude: getViewLongitude(sunPoint, degreesFromSun),
    radius: getGlobeRadius(),
    centerX: canvas.width / 2,
    centerY: canvas.height / 2,
  };
  if (transition === null) {
    return view;
  }
  return getZoomedView(view, transition.seconds);
}

// Where a point of the Earth shows on the page, in CSS pixels from the top left of the window:
// { x, y, isFront }, for the view of the last drawing (see ui/globe-city-buttons.js). The canvas
// covers the window, so a window with another shape than the canvas shows only its middle.
export function getGlobeSpot(latitude, longitude) {
  if (lastView === null) {
    return { x: 0, y: 0, isFront: false };
  }
  const spot = projectToScreen(latitude, longitude, lastView);
  const scale = getCoverScale();
  return {
    x: (window.innerWidth - canvas.width * scale) / 2 + spot.x * scale,
    y: (window.innerHeight - canvas.height * scale) / 2 + spot.y * scale,
    isFront: spot.isFront,
  };
}

// The view table changes only when the tilt, the size or the place of the disc changes. A turn only
// moves the longitude. A zoom changes it in every frame. While a zoom shows the disc at
// BLOCK_FROM_SCALE times its size or more, the table has one point for each block of 2 x 2 pixels: as
// much detail as the still globe has, and 4 times faster.
function getViewTable(view) {
  const blockSize = view.radius >= BLOCK_FROM_SCALE * getGlobeRadius() ? 2 : 1;
  const key = [view.centerLatitude, view.radius, view.centerX, view.centerY, blockSize].join(" ");
  if (key !== viewTableKey) {
    viewTableKey = key;
    viewTable = makeViewTable(view, canvas.width, canvas.height, blockSize);
  }
  return viewTable;
}

// The black space with fixed stars, made once, copied under the globe in each frame.
function getSpaceBytes() {
  if (spaceBytes !== null) {
    return spaceBytes;
  }
  spaceBytes = new Uint8ClampedArray(canvas.width * canvas.height * 4);
  for (let pixel = 0; pixel < canvas.width * canvas.height; pixel++) {
    setPixel(spaceBytes, pixel, COLORS.space);
    spaceBytes[pixel * 4 + 3] = 255;
  }
  for (let star = 0; star < STAR_COUNT; star++) {
    const x = Math.floor(pseudoRandom(star, 11) * canvas.width);
    const y = Math.floor(pseudoRandom(star, 12) * canvas.height);
    const brightness = 90 + Math.floor(pseudoRandom(star, 13) * 150);
    spaceBytes.set(
      [brightness, brightness, Math.min(255, brightness + 20), 255],
      (y * canvas.width + x) * 4,
    );
  }
  return spaceBytes;
}

// The city lights, with the sine and cosine of each latitude worked out once (see findPixelLights).
const LIGHT_POINTS = CITY_LIGHTS.map(([latitude, longitude, thousands]) => ({
  latitudeSine: Math.sin(toRadians(latitude)),
  latitudeCosine: Math.cos(toRadians(latitude)),
  longitude,
  thousands,
}));

// The day and night colors of each kind of ground.
const SEA_COLORS = [COLORS.sea, COLORS.nightSea];
const LAKE_COLORS = [COLORS.lake, COLORS.nightSea];
const ICE_COLORS = [COLORS.ice, COLORS.nightIce];
const LOW_LAND_COLORS = [COLORS.lowLand, COLORS.nightLand];
const MID_LAND_COLORS = [COLORS.midLand, COLORS.nightLand];
const HIGH_LAND_COLORS = [COLORS.highLand, COLORS.nightLand];
const MOUNTAIN_COLORS = [COLORS.mountain, COLORS.nightLand];

// The day and night colors of a map cell.
function getCellColors(cell, latitude) {
  if (cell === undefined || cell === SEA) {
    return SEA_COLORS;
  }
  if (cell === LAKE) {
    return LAKE_COLORS;
  }
  const heightM = (cell - FIRST_LAND) * HEIGHT_STEP_M;
  // Antarctica, the far north, and the ice sheet of Greenland and the high glaciers of the north.
  if (latitude < -60 || latitude > 78 || (latitude > 58 && heightM >= 1200)) {
    return ICE_COLORS;
  }
  if (heightM < 300) {
    return LOW_LAND_COLORS;
  }
  if (heightM < 1000) {
    return MID_LAND_COLORS;
  }
  if (heightM < 2500) {
    return HIGH_LAND_COLORS;
  }
  if (heightM < 4500) {
    return MOUNTAIN_COLORS;
  }
  return ICE_COLORS;
}

// How lit a point is, from 0 (night) to 1 (the sun overhead), in LIGHT_STEPS steps.
function getLight(sunShare) {
  const dayShare = Math.min(1, Math.max(0, (sunShare + TWILIGHT_SHARE / 2) / TWILIGHT_SHARE));
  const light = dayShare * (0.6 + 0.4 * Math.max(0, sunShare));
  return Math.round(light * LIGHT_STEPS) / LIGHT_STEPS;
}

function setPixel(bytes, pixel, color) {
  bytes[pixel * 4] = color[0];
  bytes[pixel * 4 + 1] = color[1];
  bytes[pixel * 4 + 2] = color[2];
}

// Mixes a color into a pixel: share 0 keeps the pixel, 1 is the color.
function mixPixel(bytes, pixel, color, share) {
  for (let channel = 0; channel < 3; channel++) {
    const old = bytes[pixel * 4 + channel];
    bytes[pixel * 4 + channel] = old + (color[channel] - old) * share;
  }
}

function drawEarth(bytes, view, table, cells, sunPoint) {
  // getSunShare, with the parts that are the same for each pixel worked out once per frame or view.
  const sunSine = Math.sin(toRadians(sunPoint.latitude));
  const sunCosine = Math.cos(toRadians(sunPoint.latitude));
  for (let index = 0; index < table.pixels.length; index++) {
    const latitude = table.latitudes[index];
    const longitude = wrapLongitude(table.longitudes[index] + view.centerLongitude);
    const cell = cells === null ? undefined : cells[getMapIndex(latitude, longitude)];
    const [day, night] = getCellColors(cell, latitude);
    const sunShare =
      table.latitudeSines[index] * sunSine +
      table.latitudeCosines[index] *
        sunCosine *
        Math.cos(toRadians(longitude - sunPoint.longitude));
    // The edge of the disc is a bit darker, so the Earth looks round.
    const light = getLight(sunShare) * (0.82 + 0.18 * table.toViewer[index]);
    const pixel = table.pixels[index];
    setPixel(bytes, pixel, night);
    mixPixel(bytes, pixel, day, light);
    // A warm band where the sun rises and sets.
    if (light > 0 && Math.abs(sunShare) < TWILIGHT_SHARE / 2) {
      mixPixel(bytes, pixel, COLORS.twilight, 0.18);
    }
    if (table.blockSize > 1) {
      copyToBlock(bytes, pixel, table.blockSize);
    }
  }
}

// Copies the color of the top left pixel of a block to the other pixels of the block.
function copyToBlock(bytes, pixel, blockSize) {
  for (let stepY = 0; stepY < blockSize; stepY++) {
    for (let stepX = 0; stepX < blockSize; stepX++) {
      const target = (pixel + stepY * canvas.width + stepX) * 4;
      bytes.copyWithin(target, pixel * 4, pixel * 4 + 3);
    }
  }
}

// A thin ring of air around the disc: light blue on the day side, dark blue on the night side.
function drawAir(bytes, view, sunPoint) {
  const steps = Math.ceil(2 * Math.PI * view.radius * 2);
  for (let step = 0; step < steps; step++) {
    const angle = (step / steps) * 2 * Math.PI;
    const x = Math.floor(view.centerX + (view.radius + 1) * Math.cos(angle));
    const y = Math.floor(view.centerY - (view.radius + 1) * Math.sin(angle));
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) {
      continue;
    }
    // The point of the Earth on the edge, just inside the ring.
    const edgeX = view.centerX + (view.radius - 1) * Math.cos(angle);
    const edgeY = view.centerY - (view.radius - 1) * Math.sin(angle);
    const edge = unprojectFromCenter(edgeX, edgeY, view);
    const edgeLongitude = wrapLongitude(edge.longitude + view.centerLongitude);
    const isDay = getSunShare(edge.latitude, edgeLongitude, sunPoint) > 0;
    setPixel(bytes, y * canvas.width + x, isDay ? COLORS.dayAir : COLORS.nightAir);
  }
}

// The city lights on the night side. The people of all places on one pixel add up, so a pixel with
// many towns shines like one city of their size, and the towns do not make a blur.
function drawCityLights(bytes, view, sunPoint) {
  const pixelLights = findPixelLights(view, sunPoint);
  // The glows first, so a glow never covers the light of the pixel next to it.
  for (const { x, y, thousands, strength } of pixelLights.values()) {
    if (thousands < GLOW_THOUSANDS) {
      continue;
    }
    for (const [stepX, stepY] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (isOnCanvas(x + stepX, y + stepY)) {
        mixPixel(bytes, (y + stepY) * canvas.width + x + stepX, COLORS.cityGlow, strength * 0.7);
      }
    }
  }
  for (const [pixel, { thousands, strength }] of pixelLights) {
    mixPixel(bytes, pixel, COLORS.cityLight, strength * getLightShare(thousands));
  }
}

// The lit pixels: a Map from the pixel index to { x, y, thousands, strength }. thousands is the people
// of all lights on the pixel, and strength how far their lights are on, from 0 near the line between
// day and night to 1 in the night.
// getSunShare and projectToScreen, with the parts that are the same for each light worked out once
// (LIGHT_POINTS) or once per picture: there are thousands of lights, and the globe can be worked out
// again in every frame while it turns.
function findPixelLights(view, sunPoint) {
  const sunSine = Math.sin(toRadians(sunPoint.latitude));
  const sunCosine = Math.cos(toRadians(sunPoint.latitude));
  const centerSine = Math.sin(toRadians(view.centerLatitude));
  const centerCosine = Math.cos(toRadians(view.centerLatitude));
  const pixelLights = new Map();
  for (const { latitudeSine, latitudeCosine, longitude, thousands } of LIGHT_POINTS) {
    const sunShare =
      latitudeSine * sunSine +
      latitudeCosine * sunCosine * Math.cos(toRadians(longitude - sunPoint.longitude));
    if (sunShare > LIGHTS_ON_SHARE) {
      continue;
    }
    const turn = toRadians(longitude - view.centerLongitude);
    const turnCosine = Math.cos(turn);
    // On the far side of the Earth.
    if (centerSine * latitudeSine + centerCosine * latitudeCosine * turnCosine <= 0) {
      continue;
    }
    const up = centerCosine * latitudeSine - centerSine * latitudeCosine * turnCosine;
    const x = Math.floor(view.centerX + view.radius * latitudeCosine * Math.sin(turn));
    const y = Math.floor(view.centerY - view.radius * up);
    // In a zoom, most of the Earth is off the canvas.
    if (!isOnCanvas(x, y)) {
      continue;
    }
    const strength = Math.min(1, (LIGHTS_ON_SHARE - sunShare) / LIGHTS_FADE_SHARE);
    const pixel = y * canvas.width + x;
    const pixelLight = pixelLights.get(pixel);
    if (pixelLight === undefined) {
      pixelLights.set(pixel, { x, y, thousands, strength });
      continue;
    }
    pixelLight.thousands += thousands;
    pixelLight.strength = Math.max(pixelLight.strength, strength);
  }
  return pixelLights;
}

// How much of the light color a pixel with this many thousand people gets (see DIMMEST_LIGHT).
function getLightShare(thousands) {
  const scale =
    Math.log(thousands / DIMMEST_LIGHT_THOUSANDS) /
    Math.log(FULL_LIGHT_THOUSANDS / DIMMEST_LIGHT_THOUSANDS);
  return DIMMEST_LIGHT + (1 - DIMMEST_LIGHT) * Math.min(1, Math.max(0, scale));
}

function isOnCanvas(x, y) {
  if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) {
    return false;
  }
  return true;
}

// A red dot with a white ring on the shown place, when it is on the side that faces the viewer.
function drawPlaceDot(bytes, view) {
  const spot = projectToScreen(place.latitude, place.longitude, view);
  if (!spot.isFront) {
    return;
  }
  const left = Math.floor(spot.x) - 1;
  const top = Math.floor(spot.y) - 1;
  for (let y = top - 1; y <= top + 2; y++) {
    for (let x = left - 1; x <= left + 2; x++) {
      const isMiddle = x >= left && x <= left + 1 && y >= top && y <= top + 1;
      setPixel(bytes, y * canvas.width + x, isMiddle ? COLORS.placeDot : COLORS.placeRing);
    }
  }
}

// The sun point for the page time now, rounded, so at the real speed most frames show the same
// picture: the sun point moves 0.1 degree in 24 seconds. The view follows the sun point, so it turns in
// the same steps.
function getRoundedSunPoint(now) {
  const sunTimes = getPlaceSunTimes(now);
  const exactSunPoint = getSunPoint(
    place.longitude,
    getCurrentHour(now),
    sunTimes.solarNoon,
    sunTimes.declination,
  );
  return {
    latitude: Math.round(exactSunPoint.latitude * 100) / 100,
    longitude: Math.round(exactSunPoint.longitude * 10) / 10,
  };
}

// Draws the globe on the screen canvas for the page time now. An opacity below 1 draws it partly
// see-through over the scene, on the way between the globe and the scene.
export function drawGlobe(now, opacity = 1) {
  if (imageData === null) {
    imageData = new ImageData(canvas.width, canvas.height);
  }
  spinAfterDrag();
  const sunPoint = getRoundedSunPoint(now);
  const view = getView(sunPoint);
  lastView = view;
  const cells = getWorldMapCells();
  const newPictureKey = [
    view.centerLatitude,
    view.centerLongitude,
    view.radius,
    view.centerX,
    view.centerY,
    sunPoint.latitude,
    sunPoint.longitude,
    place.latitude,
    place.longitude,
    cells !== null,
  ].join(" ");
  if (newPictureKey !== pictureKey) {
    pictureKey = newPictureKey;
    const bytes = imageData.data;
    bytes.set(getSpaceBytes());
    drawEarth(bytes, view, getViewTable(view), cells, sunPoint);
    drawAir(bytes, view, sunPoint);
    drawCityLights(bytes, view, sunPoint);
    drawPlaceDot(bytes, view);
  }
  if (opacity < 1) {
    drawPictureOver(opacity);
    return;
  }
  // putImageData ignores the grid scale of the context, so it fills the canvas pixel for pixel.
  canvas.getContext("2d").putImageData(imageData, 0, 0);
}

// Draws the globe picture over the scene, partly see-through. putImageData replaces the pixels and
// cannot mix them, so the picture goes on a canvas of its own first, and drawImage mixes it in.
function drawPictureOver(opacity) {
  if (fadeCanvas === null) {
    fadeCanvas = document.createElement("canvas");
    fadeCanvas.width = canvas.width;
    fadeCanvas.height = canvas.height;
  }
  fadeCanvas.getContext("2d").putImageData(imageData, 0, 0);
  const screen = canvas.getContext("2d");
  screen.save();
  // Canvas pixels, not grid steps, like putImageData.
  screen.setTransform(1, 0, 0, 1, 0, 0);
  screen.globalAlpha = opacity;
  screen.drawImage(fadeCanvas, 0, 0);
  screen.restore();
}

if (isFirstVisit()) {
  turnToTimeZone();
}
showGlobeClass();
