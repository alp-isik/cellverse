// The color of the title: light letters over a dark picture, and dark ink over a bright one, like snow. Where the picture
// behind a line is not dark or bright enough for them, a soft shade lies under that line, only as strong as the line needs. So
// the text always has a contrast of at least 4.5:1 (WCAG AA), and mostly there is no shade to see. title.css has the shape.

import { canvas as background, getCoverScale } from "../world/drawing/canvas.js";

// color: the letters. shade: what lies under them. The same colors as in title.css.
const INKS = {
  light: { color: [255, 246, 228], shade: [8, 12, 28] },
  dark: { color: [20, 26, 44], shade: [238, 242, 250] },
};
// A bit more than the 4.5:1 of WCAG AA, for what moves between 2 checks.
const CONTRAST = 4.7;
// Single bright or dark specks behind a line do not count, like a flake or a gap between leaves.
const SPECKS = 0.01;
const STRENGTH_STEP = 0.02;
const MOST_STRENGTH = 0.9;
// The letters keep their color until the other one needs so much less shade: else a cloud could turn them back and forth.
const KEEP_MARGIN = 0.15;
// The picture changes slowly, and to read it back from the graphics card takes time.
const CHECK_SECONDS = 1;

const title = document.getElementById("title");
const reader = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
let ink = null;
let lastCheckMs = -Infinity;
let lastKind = "";

function toLinear(value) {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
}

function getLuminance([r, g, b]) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrast(first, second) {
  const [low, high] = [getLuminance(first), getLuminance(second)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

// How strong the shade of an ink must be, from 0 to 0.9, so that its letters are easy to read on these pixels.
export function getShadeStrength(pixels, inkName) {
  const { color, shade } = INKS[inkName];
  const sorted = pixels
    .map((pixel) => ({ pixel, light: getLuminance(pixel) }))
    .sort((a, b) => (inkName === "light" ? b.light - a.light : a.light - b.light));
  // The pixel that is the most like the letters.
  const { pixel } = sorted[Math.floor(sorted.length * SPECKS)];
  for (let strength = 0; strength < MOST_STRENGTH; strength += STRENGTH_STEP) {
    const shaded = pixel.map((value, i) => value + (shade[i] - value) * strength);
    if (getContrast(color, shaded) >= CONTRAST) {
      return strength;
    }
  }
  return MOST_STRENGTH;
}

// The ink for the whole title, "light" or "dark": the one that needs less shade. lines: the pixels behind each line.
// oldInk: the one that shows, or null.
export function pickInk(lines, oldInk) {
  const need = (inkName) => Math.max(...lines.map((pixels) => getShadeStrength(pixels, inkName)));
  const gain = need("light") - need("dark");
  if (oldInk !== null && Math.abs(gain) < KEEP_MARGIN) {
    return oldInk;
  }
  return gain > 0 ? "dark" : "light";
}

// The pixels that show behind a box of the page now, one for each unit of the picture. layers: the canvases that show, the
// lowest first. Each covers the window.
function readBehind({ left, top, width, height }, layers) {
  const scale = getCoverScale();
  const [columns, rows] = [width, height].map((size) => Math.max(1, Math.ceil(size / scale)));
  reader.canvas.width = columns;
  reader.canvas.height = rows;
  for (const layer of layers) {
    const zoom = Math.max(window.innerWidth / layer.width, window.innerHeight / layer.height);
    const x = (layer.width - window.innerWidth / zoom) / 2 + left / zoom;
    const y = (layer.height - window.innerHeight / zoom) / 2 + top / zoom;
    reader.drawImage(layer, x, y, width / zoom, height / zoom, 0, 0, columns, rows);
  }
  const { data } = reader.getImageData(0, 0, columns, rows);
  return Array.from({ length: columns * rows }, (_, i) => [...data.subarray(i * 4, i * 4 + 3)]);
}

// Runs right after each drawing (see frame-loop.js): only then the graphics card still has the picture. paintedCanvas:
// the painted view under #background, or null. topCanvas: the display mode or the painted globe over both, or null. kind:
// what shows, like "globe 26": another kind is another picture, so the title follows at once.
export function updateShade(paintedCanvas, topCanvas, kind) {
  const now = performance.now();
  if (kind === lastKind && now - lastCheckMs < CHECK_SECONDS * 1000) {
    return;
  }
  lastKind = kind;
  lastCheckMs = now;
  const layers = [paintedCanvas, background, topCanvas].filter((layer) => layer !== null);
  const lines = [...title.querySelectorAll(".title-line")]
    .map((element) => ({ element, box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.height > 0)
    .map(({ element, box }) => ({ element, pixels: readBehind(box, layers) }));
  if (lines.length === 0) {
    return;
  }
  ink = pickInk(
    lines.map(({ pixels }) => pixels),
    ink,
  );
  title.dataset.ink = ink;
  for (const { element, pixels } of lines) {
    element.style.setProperty("--shade", getShadeStrength(pixels, ink).toFixed(2));
  }
}
