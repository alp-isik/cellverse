// The Globe view: the whole Earth from space, in place of the scene. It shows the real land and sea
// (see world-map.js), the line between day and night for the page time, city lights on the night side
// (see city-lights.js), and a dot on the shown place. The clock moves into the "Your place" card (see
// ui/place-card.js), and the big cities get buttons (see ui/globe-city-buttons.js). Key G and the View
// row of the panel turn it on and off, ?globe in the address opens it, and so does a first visit. A
// drag or Shift and the arrow keys turn the globe. After a drag it spins on and slows down, and with no
// input for a few seconds it turns slowly by itself, like the real Earth. A click on a city zooms into
// it (zoomGlobeTo).

import { canvas, getCoverScale } from "../drawing/canvas.js";
import { pseudoRandom, toRadians } from "../drawing/math.js";
import { getCurrentHour } from "../../core/time.js";
import { getTestValue, setTestValue } from "../../core/test-values.js";
import { prefersLessMotion } from "../../core/motion.js";
import { getPlaceSunTimes } from "../sky/sun.js";
import { hasSavedPlace, place } from "../../place/place.js";
import { isEditMode } from "../../ui/edit.js";
import { CITY_LIGHTS } from "./city-lights.js";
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
// A city of this many million people or more gets a glow around its light.
const BIG_CITY_MILLIONS = 8;
const SMALL_CITY_MILLIONS = 2;
// The zoom into a city or the visitor's place: the disc grows this many times in this many seconds.
const ZOOM_SCALE = 8;
const ZOOM_SECONDS = 1;
// With no input for this many seconds, the globe turns by itself, at one turn in 2 minutes. It speeds
// up over 1 second, so it does not jump into motion.
const SELF_TURN_AFTER_SECONDS = 5;
const SELF_TURN_DEGREES_PER_SECOND = 3;
// After a drag, the globe spins on at the speed of the drag, and the speed falls by about two thirds
// in each SPIN_SLOW_DOWN_SECONDS, so it stops in about 1.5 seconds. A drag that stood still for
// SPIN_HOLD_SECONDS before the release does not spin.
const SPIN_SLOW_DOWN_SECONDS = 0.35;
const SPIN_STOP_DEGREES_PER_SECOND = 0.5;
const SPIN_HOLD_SECONDS = 0.1;
// The longest time step of a turn, so a tab that was in the background does not jump.
const MAX_TURN_STEP_SECONDS = 0.1;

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
// How far a drag turned the globe from the view on the place, in degrees.
let turnDegrees = 0;
let tiltDegrees = 0;
// The place the turn is for. A new place resets the turn, so its dot shows.
let turnPlaceKey = "";
// The spin after a drag, in degrees of longitude per second to the east (0: no spin), and the speed of
// the drag, worked out from its last move.
let spinDegreesPerSecond = 0;
let dragDegreesPerSecond = 0;
let lastDragMs = 0;
// True while a pointer holds the globe (see ui/globe-drag.js).
let isHeld = false;
// The time of the last input on the globe, and of the last step of the turn (null: no step yet).
let lastInputMs = performance.now();
let lastTurnMs = null;
// The zoom into a point: { latitude, longitude, startMs, onDone }, or null.
let zoom = null;
// The view of the last drawing, for the buttons of the cities (getGlobeSpot).
let lastView = null;

let viewTable = null;
let viewTableKey = "";
let imageData = null;
let spaceBytes = null;
// What the last globe picture shows. While it stays the same, the picture is not worked out again.
let pictureKey = "";

// The edit mode shows the scene, so its parts can be dragged. The globe comes back after it.
export function isGlobeShown() {
  return isShown && !isEditMode();
}

// True when the visitor picked the Globe view, also while the edit mode shows the scene.
export function isGlobeChosen() {
  return isShown;
}

// While the globe shows, the clock is in the "Your place" card, and a drag with a finger turns the
// globe instead of moving the page (see styles.css). The edit mode calls it too (see panel.js).
export function showGlobeClass() {
  document.documentElement.classList.toggle("globe-shown", isGlobeShown());
}

// Shows or hides the globe. ?globe in the address follows, so a reload keeps it. A zoom on its way
// stops. The globe that comes back waits a few seconds before it turns by itself.
export function setGlobeShown(shown) {
  isShown = shown;
  zoom = null;
  spinDegreesPerSecond = 0;
  lastInputMs = performance.now();
  showGlobeClass();
  if (shown) {
    setTestValue("globe", "");
  } else if (getTestValue("globe") !== null) {
    setTestValue("globe", null);
  }
}

// A pointer takes hold of the globe (see ui/globe-drag.js): a spin stops.
export function holdGlobe() {
  isHeld = true;
  spinDegreesPerSecond = 0;
  dragDegreesPerSecond = 0;
  lastInputMs = performance.now();
}

// The pointer lets go: the globe spins on at the speed of the drag, unless the drag stood still just
// before, or the visitor asked for less motion.
export function releaseGlobe() {
  isHeld = false;
  const now = performance.now();
  lastInputMs = now;
  if (prefersLessMotion() || now - lastDragMs > SPIN_HOLD_SECONDS * 1000) {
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
// panel.js). It counts as input, so the globe stops turning by itself.
export function turnViewBy(degreesEast, degreesNorth) {
  lastInputMs = performance.now();
  spinDegreesPerSecond = 0;
  turnDegrees = wrapLongitude(turnDegrees + degreesEast);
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
  const timeZoneLongitude = -new Date().getTimezoneOffset() / 4;
  turnPlaceKey = getPlaceKey();
  turnDegrees = wrapLongitude(timeZoneLongitude - place.longitude);
}

// Starts a zoom into a point of the Earth, and calls onDone when it ends, about 1 second later. With
// less motion (prefers-reduced-motion), there is no zoom: onDone runs at once.
export function zoomGlobeTo(latitude, longitude, onDone) {
  spinDegreesPerSecond = 0;
  lastInputMs = performance.now();
  if (prefersLessMotion()) {
    onDone();
    return;
  }
  zoom = { latitude, longitude, startMs: performance.now(), onDone };
}

export function isGlobeZooming() {
  return zoom !== null;
}

// True while the view moves on its own fast enough to need more frames: a zoom or a spin.
export function isGlobeMoving() {
  if (zoom !== null || spinDegreesPerSecond !== 0) {
    return true;
  }
  return false;
}

// The spin after a drag, which slows down, and the slow turn with no input. Both move the view, not
// the time. The time comes from performance.now, which the screenshot tool freezes, so there the globe
// stands still.
function turnOnItsOwn() {
  const now = performance.now();
  const seconds =
    lastTurnMs === null ? 0 : Math.min(MAX_TURN_STEP_SECONDS, (now - lastTurnMs) / 1000);
  lastTurnMs = now;
  if (spinDegreesPerSecond !== 0) {
    turnDegrees = wrapLongitude(turnDegrees + spinDegreesPerSecond * seconds);
    spinDegreesPerSecond *= Math.exp(-seconds / SPIN_SLOW_DOWN_SECONDS);
    if (Math.abs(spinDegreesPerSecond) < SPIN_STOP_DEGREES_PER_SECOND) {
      spinDegreesPerSecond = 0;
      lastInputMs = now;
    }
    return;
  }
  const idleSeconds = (now - lastInputMs) / 1000;
  if (isHeld || zoom !== null || prefersLessMotion() || idleSeconds < SELF_TURN_AFTER_SECONDS) {
    return;
  }
  // The real Earth turns to the east, so the land moves to the right and the view moves west.
  const speedShare = Math.min(1, idleSeconds - SELF_TURN_AFTER_SECONDS);
  turnDegrees = wrapLongitude(turnDegrees - SELF_TURN_DEGREES_PER_SECOND * speedShare * seconds);
}

// An ease in and out: slow at the start and at the end. share and the answer go from 0 to 1.
function easeInOut(share) {
  if (share < 0.5) {
    return 2 * share * share;
  }
  return 1 - (2 - 2 * share) ** 2 / 2;
}

// The view while it zooms: the disc grows, and the zoom point slides to the middle of the canvas.
function getZoomedView(view, share) {
  const eased = easeInOut(share);
  const scale = ZOOM_SCALE ** eased;
  const spot = projectToScreen(zoom.latitude, zoom.longitude, view);
  const spotX = spot.x + (view.centerX - spot.x) * eased;
  const spotY = spot.y + (view.centerY - spot.y) * eased;
  return {
    ...view,
    radius: view.radius * scale,
    centerX: spotX - (spot.x - view.centerX) * scale,
    centerY: spotY - (spot.y - view.centerY) * scale,
  };
}

// How far the zoom is, from 0 to 1.
function getZoomShare() {
  return Math.min(1, (performance.now() - zoom.startMs) / (ZOOM_SECONDS * 1000));
}

// The view on the place, turned by the drag, and zoomed while a zoom runs.
function getView() {
  const placeKey = getPlaceKey();
  if (placeKey !== turnPlaceKey) {
    turnPlaceKey = placeKey;
    turnDegrees = 0;
    tiltDegrees = 0;
  }
  const view = {
    centerLatitude: place.latitude - PLACE_ABOVE_MIDDLE_DEGREES + tiltDegrees,
    centerLongitude: wrapLongitude(place.longitude + turnDegrees),
    radius: getGlobeRadius(),
    centerX: canvas.width / 2,
    centerY: canvas.height / 2,
  };
  if (zoom === null) {
    return view;
  }
  return getZoomedView(view, getZoomShare());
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
// moves the longitude.
function getViewTable(view) {
  const key = [view.centerLatitude, view.radius, view.centerX, view.centerY].join(" ");
  if (key !== viewTableKey) {
    viewTableKey = key;
    viewTable = makeViewTable(view, canvas.width, canvas.height);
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

function drawCityLights(bytes, view, sunPoint) {
  for (const [, latitude, longitude, millions] of CITY_LIGHTS) {
    const sunShare = getSunShare(latitude, longitude, sunPoint);
    if (sunShare > LIGHTS_ON_SHARE) {
      continue;
    }
    const spot = projectToScreen(latitude, longitude, view);
    if (!spot.isFront) {
      continue;
    }
    const x = Math.floor(spot.x);
    const y = Math.floor(spot.y);
    const strength = Math.min(1, (LIGHTS_ON_SHARE - sunShare) / LIGHTS_FADE_SHARE);
    const coreStrength = millions < SMALL_CITY_MILLIONS ? strength * 0.6 : strength;
    mixPixel(bytes, y * canvas.width + x, COLORS.cityLight, coreStrength);
    if (millions >= BIG_CITY_MILLIONS) {
      for (const [stepX, stepY] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        mixPixel(bytes, (y + stepY) * canvas.width + x + stepX, COLORS.cityGlow, strength * 0.7);
      }
    }
  }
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

// Draws the globe on the screen canvas for the page time now.
export function drawGlobe(now) {
  if (imageData === null) {
    imageData = new ImageData(canvas.width, canvas.height);
  }
  turnOnItsOwn();
  const view = getView();
  lastView = view;
  const sunTimes = getPlaceSunTimes(now);
  const sunPoint = getSunPoint(
    place.longitude,
    getCurrentHour(now),
    sunTimes.solarNoon,
    sunTimes.declination,
  );
  const cells = getWorldMapCells();
  // At the real speed the sun point moves 0.1 degree in 24 seconds, so most frames show the same.
  const newPictureKey = [
    view.centerLatitude,
    view.centerLongitude,
    view.radius,
    view.centerX,
    view.centerY,
    sunPoint.latitude.toFixed(2),
    sunPoint.longitude.toFixed(1),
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
  // putImageData ignores the grid scale of the context, so it fills the canvas pixel for pixel.
  canvas.getContext("2d").putImageData(imageData, 0, 0);
  // The zoom ends after its last picture.
  if (zoom !== null && getZoomShare() >= 1) {
    const onDone = zoom.onDone;
    zoom = null;
    onDone();
  }
}

if (isFirstVisit()) {
  turnToTimeZone();
}
showGlobeClass();
