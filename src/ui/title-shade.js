// The shade behind the title. The picture gets darker around the text, only as much as the text needs there: nothing
// over a night, more over a bright sky or snow. So the cream text always has a contrast of at least 4.5:1 (WCAG AA).

import { canvas as background } from "../world/drawing/canvas.js";

const SHADE = [8, 12, 28];
// The lightest a pixel behind the cream text may be (relative luminance), for a contrast of 4.7:1.
const LIGHTEST_BEHIND = 0.155;
// The shade goes from full to nothing over this many units.
export const REACH = 50;
// One pixel of the shade canvas for this many units: it is only a soft gradient.
const UNITS_PER_PIXEL = 4;
// The picture changes slowly, and to read it back from the graphics card takes time.
const CHECK_SECONDS = 1;
const LEAST_CHANGE = 0.02;

const shadeCanvas = document.getElementById("title-shade");
const reader = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

// The boxes of the text in units from the left and top edge of the window, and how strong the shade is behind each.
let boxes = [];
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

function drawShade() {
  const width = Math.ceil(windowSize.width / UNITS_PER_PIXEL);
  const height = Math.ceil(windowSize.height / UNITS_PER_PIXEL);
  shadeCanvas.width = width;
  shadeCanvas.height = height;
  const ctx = shadeCanvas.getContext("2d");
  const image = ctx.createImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    const x = ((i % width) + 0.5) * UNITS_PER_PIXEL;
    const y = (Math.floor(i / width) + 0.5) * UNITS_PER_PIXEL;
    let most = 0;
    boxes.forEach((box, k) => {
      const sideways = Math.max(box.x - x, 0, x - (box.x + box.width));
      const upward = Math.max(box.y - y, 0, y - (box.y + box.height));
      const near = Math.max(0, 1 - Math.hypot(sideways, upward) / REACH);
      most = Math.max(most, strengths[k] * near * near * (3 - 2 * near));
    });
    image.data.set([...SHADE, 255 * most], i * 4);
  }
  ctx.putImageData(image, 0, 0);
}

// The text has a new place or size: the shade follows with the next frame. size: the window in units.
export function placeShade(newBoxes, size) {
  const isSame = JSON.stringify([boxes, windowSize]) === JSON.stringify([newBoxes, size]);
  if (isSame) {
    return;
  }
  boxes = newBoxes;
  windowSize = size;
  strengths = [];
  lastCheckMs = -Infinity;
}

// Runs right after each drawing (see frame-loop.js): only then the graphics card still has the picture. paintedCanvas:
// the painted view under #background, or null. cellsCanvas: the display mode over both, or null. kind: what shows, like
// "globe": another kind is another picture, so the shade follows at once.
export function updateShade(paintedCanvas, cellsCanvas, kind) {
  const now = performance.now();
  const isSameSoon = kind === lastKind && now - lastCheckMs < CHECK_SECONDS * 1000;
  if (boxes.length === 0 || isSameSoon) {
    return;
  }
  lastKind = kind;
  lastCheckMs = now;
  const layers = [paintedCanvas, background, cellsCanvas].filter((layer) => layer !== null);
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
