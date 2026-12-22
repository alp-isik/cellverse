// The shade behind the title: a soft dark edge that follows each letter, like under the subtitles of a film. It is only
// as strong as the text needs there: nearly nothing over a night, more over a bright sky or snow. So the cream text
// always has a contrast of at least 4.5:1 (WCAG AA), and the picture between the letters stays as it is.

import { canvas as background } from "../world/drawing/canvas.js";
import { PIXELS_PER_UNIT } from "./title-layout.js";

const SHADE = [8, 12, 28];
// The lightest a pixel behind the cream text may be (relative luminance), for a contrast of 4.7:1.
const LIGHTEST_BEHIND = 0.155;
// How soft the edge of a letter is, in pixels of the title canvas. A thin line gives a weak shadow, so it is laid down
// some times.
const SOFTNESS = 9;
const LAYERS = 10;
// How far around a box its shade can reach, in units.
const REACH = 8;
// The picture changes slowly, and to read it back from the graphics card takes time.
const CHECK_SECONDS = 1;
const LEAST_CHANGE = 0.02;

const shadeCanvas = document.getElementById("title-shade");
const reader = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

// The boxes of the text in units from the left and top edge of the window, with the soft shape of the text of each at
// full strength (halo), and how strong the shade is behind it.
let boxes = [];
let halos = [];
let strengths = [];
let windowSize = { width: 0, height: 0, scale: 1 };
let lastCheckMs = -Infinity;
let lastKind = "";

function toLinear(value) {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
}

function getLuminance([r, g, b]) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

// How strong the shade must be, from 0 to 1, so that the lightest of these pixels stays behind the text.
export function getShadeStrength(pixels) {
  const sorted = pixels
    .map((color) => ({ color, light: getLuminance(color) }))
    .sort((a, b) => a.light - b.light);
  const { color } = sorted[Math.floor(sorted.length * 0.995)];
  for (let strength = 0.12; strength < 0.9; strength += 0.02) {
    const shaded = color.map((value, i) => value + (SHADE[i] - value) * strength);
    if (getLuminance(shaded) <= LIGHTEST_BEHIND) {
      return strength;
    }
  }
  return 0.9;
}

// The pixels that show behind a box now. layers: the canvases that show, the lowest first. Each covers the window.
function readBehind(box, layers) {
  const width = Math.ceil(box.width);
  const height = Math.ceil(box.height);
  reader.canvas.width = width;
  reader.canvas.height = height;
  for (const layer of layers) {
    const zoom = Math.max(windowSize.width / layer.width, windowSize.height / layer.height);
    const left = (layer.width - windowSize.width / zoom) / 2;
    const top = (layer.height - windowSize.height / zoom) / 2;
    reader.drawImage(
      layer,
      left + box.x / zoom,
      top + box.y / zoom,
      width / zoom,
      height / zoom,
      0,
      0,
      width,
      height,
    );
  }
  const { data } = reader.getImageData(0, 0, width, height);
  return Array.from({ length: width * height }, (_, i) => [...data.subarray(i * 4, i * 4 + 3)]);
}

// The part of the title canvas that the shade of a box can reach, in its pixels.
function getPart(box) {
  return [box.x - REACH, box.y - REACH, box.width + 2 * REACH, box.height + 2 * REACH].map(
    (value) => Math.round(value * PIXELS_PER_UNIT),
  );
}

// Draws only the shadow of the text in a box: the text itself stays left of the canvas.
function makeHalo(textCanvas, box) {
  const part = getPart(box);
  const [, , width, height] = part;
  const halo = document.createElement("canvas");
  halo.width = width;
  halo.height = height;
  const ctx = halo.getContext("2d");
  ctx.shadowColor = `rgb(${SHADE.join(" ")})`;
  ctx.shadowBlur = SOFTNESS;
  ctx.shadowOffsetX = width;
  // Only the text of this box, not of the one next to it.
  const [top, bottom] = [REACH, REACH + box.height].map((value) => value * PIXELS_PER_UNIT);
  for (let layer = 0; layer < LAYERS; layer++) {
    ctx.drawImage(
      textCanvas,
      part[0],
      part[1] + top,
      width,
      bottom - top,
      -width,
      top,
      width,
      bottom - top,
    );
  }
  return halo;
}

function drawShade() {
  shadeCanvas.width = Math.ceil(windowSize.width * PIXELS_PER_UNIT);
  shadeCanvas.height = Math.ceil(windowSize.height * PIXELS_PER_UNIT);
  const ctx = shadeCanvas.getContext("2d");
  boxes.forEach((box, i) => {
    ctx.globalAlpha = strengths[i] ?? 0;
    ctx.drawImage(halos[i], getPart(box)[0], getPart(box)[1]);
  });
}

// The text is another one, or has a new place or size: the shade follows with the next frame. size: the window in units.
export function placeShade(textCanvas, newBoxes, size) {
  halos = newBoxes.map((box) => makeHalo(textCanvas, box));
  const isSame = JSON.stringify([boxes, windowSize]) === JSON.stringify([newBoxes, size]);
  if (isSame) {
    drawShade();
    return;
  }
  boxes = newBoxes;
  windowSize = size;
  strengths = [];
  lastCheckMs = -Infinity;
}

// Runs right after each drawing (see frame-loop.js): only then the graphics card still has the picture. paintedCanvas:
// the painted view under #background, or null. topCanvas: the display mode or the painted globe over both, or null. kind: what shows, like
// "globe 26": another kind is another picture, so the shade follows at once.
export function updateShade(paintedCanvas, topCanvas, kind) {
  const now = performance.now();
  const isSameSoon = kind === lastKind && now - lastCheckMs < CHECK_SECONDS * 1000;
  if (boxes.length === 0 || isSameSoon) {
    return;
  }
  lastKind = kind;
  lastCheckMs = now;
  const layers = [paintedCanvas, background, topCanvas].filter((layer) => layer !== null);
  const needed = boxes.map((box) => getShadeStrength(readBehind(box, layers)));
  const isSame =
    strengths.length === needed.length &&
    needed.every((strength, i) => Math.abs(strength - strengths[i]) < LEAST_CHANGE);
  if (isSame) {
    return;
  }
  strengths = needed;
  drawShade();
}
