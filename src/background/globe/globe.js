// The Globe view: the whole Earth from space, in place of the scene. It shows the real land and sea
// (see world-map.js), the line between day and night for the page time, city lights on the night side
// (see city-lights.js), and a dot on the shown place. The clock stays on top. Key G and the View row
// of the panel turn it on and off, ?globe in the address opens it, and a drag or Shift and the arrow
// keys turn the globe.

import { canvas, getCoverScale } from "../drawing/canvas.js";
import { pseudoRandom, toRadians } from "../drawing/math.js";
import { getCurrentHour } from "../../core/time.js";
import { getTestValue, setTestValue } from "../../core/test-values.js";
import { getPlaceSunTimes } from "../sky/sun.js";
import { place } from "../../place/place.js";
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

// The place shows this many degrees above the middle of the disc, so the clock in the middle of the
// screen does not cover its dot.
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

let isShown = getTestValue("globe") !== null;
// How far a drag turned the globe from the view on the place, in degrees.
let turnDegrees = 0;
let tiltDegrees = 0;
// The place the turn is for. A new place resets the turn, so its dot shows.
let turnPlaceKey = "";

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

// While the globe shows, a drag with a finger turns it, instead of moving the page (see styles.css).
function showGlobeClass() {
  document.documentElement.classList.toggle("globe-shown", isShown);
}

// Shows or hides the globe. ?globe in the address follows, so a reload keeps it.
export function setGlobeShown(shown) {
  isShown = shown;
  showGlobeClass();
  if (shown) {
    setTestValue("globe", "");
  } else if (getTestValue("globe") !== null) {
    setTestValue("globe", null);
  }
}

// Turns the globe by a drag of this many screen pixels. The land follows the pointer, so a drag to the
// right shows more of the west.
export function turnGlobeBy(screenPixelsRight, screenPixelsDown) {
  const degreesPerPixel = 180 / Math.PI / getGlobeRadius() / getCoverScale();
  turnViewBy(-screenPixelsRight * degreesPerPixel, screenPixelsDown * degreesPerPixel);
}

// Moves the middle of the view this many degrees to the east and to the north (see the keys in
// panel.js).
export function turnViewBy(degreesEast, degreesNorth) {
  turnDegrees += degreesEast;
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

function getGlobeRadius() {
  const shown = getShownCanvasSize();
  return Math.max(
    20,
    Math.min(MAX_RADIUS, Math.floor(Math.min(shown.width, shown.height) / 2) - EDGE_ROOM),
  );
}

// The view on the place, turned by the drag.
function getView() {
  const placeKey = place.latitude + " " + place.longitude;
  if (placeKey !== turnPlaceKey) {
    turnPlaceKey = placeKey;
    turnDegrees = 0;
    tiltDegrees = 0;
  }
  return {
    centerLatitude: place.latitude - PLACE_ABOVE_MIDDLE_DEGREES + tiltDegrees,
    centerLongitude: wrapLongitude(place.longitude + turnDegrees),
    radius: getGlobeRadius(),
    centerX: canvas.width / 2,
    centerY: canvas.height / 2,
  };
}

// The view table changes only when the tilt or the size changes. A turn only moves the longitude.
function getViewTable(view) {
  const key = view.centerLatitude + " " + view.radius;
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
  const view = getView();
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
}

showGlobeClass();
