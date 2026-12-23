// The coarse globe, for a page without a graphics card (see painted-globe.js for the painted one): space with its stars, the Earth with its day and night side, the air
// around it, the city lights and the dot on the shown place. It writes every canvas pixel into one
// ImageData. globe.js holds the view and what moves it.

import { pseudoRandom, toRadians } from "../../core/math.js";
import { place } from "../../place/place.js";
import { canvas, getCoverScale } from "../drawing/canvas.js";
import {
  getSunShare,
  makeViewTable,
  projectToScreen,
  unprojectFromCenter,
  wrapLongitude,
} from "./globe-math.js";
import {
  FIRST_LAND,
  HEIGHT_STEP_M,
  LAKE,
  SEA,
  getCityLights,
  getMapIndex,
  getWorldMapCells,
} from "./world-map.js";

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

let viewTable = null;
let viewTableKey = "";
let imageData = null;
let spaceBytes = null;
// A canvas for the globe picture while it fades over the scene (see drawPictureOver).
let fadeCanvas = null;
// What the last globe picture shows. While it stays the same, the picture is not worked out again.
let pictureKey = "";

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
let lightPoints = [];

function getLightPoints() {
  if (lightPoints.length !== getCityLights().length) {
    lightPoints = getCityLights().map(([latitude, longitude, thousands]) => ({
      latitudeSine: Math.sin(toRadians(latitude)),
      latitudeCosine: Math.cos(toRadians(latitude)),
      longitude,
      thousands,
    }));
  }
  return lightPoints;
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
// (getLightPoints) or once per picture: there are thousands of lights, and the globe can be worked out
// again in every frame while it turns.
function findPixelLights(view, sunPoint) {
  const sunSine = Math.sin(toRadians(sunPoint.latitude));
  const sunCosine = Math.cos(toRadians(sunPoint.latitude));
  const centerSine = Math.sin(toRadians(view.centerLatitude));
  const centerCosine = Math.cos(toRadians(view.centerLatitude));
  const pixelLights = new Map();
  for (const { latitudeSine, latitudeCosine, longitude, thousands } of getLightPoints()) {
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

// Only the dark space, for the moment before the painted globe is there.
export function drawSpace(opacity) {
  const screen = canvas.getContext("2d");
  screen.save();
  screen.setTransform(1, 0, 0, 1, 0, 0);
  screen.globalAlpha = opacity;
  screen.fillStyle = `rgb(${COLORS.space.join(" ")})`;
  screen.fillRect(0, 0, canvas.width, canvas.height);
  screen.restore();
}

// Draws the globe picture on the screen canvas. The Earth is worked out again only when the picture
// changes. An opacity below 1 draws it partly see-through over the scene.
export function drawGlobePicture(view, sunPoint, opacity) {
  if (imageData === null) {
    imageData = new ImageData(canvas.width, canvas.height);
  }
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
