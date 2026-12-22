// The change between a drawn scene and a painted one. The drawn world is on #background, and a painted view lies on a
// canvas under it (see painted/painted-pictures.js). So the change clears the pixels of #background one after the
// other, or brings them back, and the other picture shows through. Nothing slides and nothing fades: a visitor asked
// for a calm picture. With less motion (prefers-reduced-motion), it is a plain cut.

import { HEIGHT, WIDTH, canvas, ctx } from "./drawing/canvas.js";
import { prefersLessMotion } from "../core/device.js";
import { getNoise, getRandom } from "../painted/engine/math.js";

const CHANGE_SECONDS = 1.6;
// The pixels go in clumps of about this many canvas pixels, with loose edges.
const CLUMP = 24;

// What shows: "drawn", "painted", or null before the first picture.
let shown = null;
// The real time the change began, or null while none runs.
let startTime = null;
// The canvas that clears: a pixel that is set in it is cleared from #background.
let eraser = null;
let eraserShare = null;
let turns = null;

// Tells what shows from now on. A change begins when it is another one than before. canChange: false for a plain cut.
export function showKind(kind, realTime, canChange) {
  if (kind !== shown) {
    const isFirst = shown === null;
    shown = kind;
    startTime = isFirst || !canChange || prefersLessMotion() ? null : realTime;
  }
  if (startTime !== null && realTime - startTime >= CHANGE_SECONDS) {
    startTime = null;
  }
}

// True after the first scene, drawn or painted.
export function hasShownScene() {
  if (shown === null) {
    return false;
  }
  return true;
}

export function isPictureChanging() {
  if (startTime === null) {
    return false;
  }
  return true;
}

// At which share of the change each pixel turns.
function makeTurns() {
  const all = new Float32Array(canvas.width * canvas.height);
  for (let i = 0; i < all.length; i++) {
    const x = i % canvas.width;
    const y = Math.floor(i / canvas.width);
    all[i] = 0.65 * getNoise(x / CLUMP, y / CLUMP) + 0.35 * getRandom(x, y);
  }
  return all;
}

// Clears the part of the drawn picture that is gone now, or not there yet.
export function clearChangingPixels(realTime) {
  turns ??= makeTurns();
  if (eraser === null) {
    const eraserCanvas = document.createElement("canvas");
    eraserCanvas.width = canvas.width;
    eraserCanvas.height = canvas.height;
    const eraserCtx = eraserCanvas.getContext("2d");
    const image = eraserCtx.createImageData(canvas.width, canvas.height);
    eraser = { canvas: eraserCanvas, ctx: eraserCtx, image };
  }
  const passed = Math.min(1, (realTime - startTime) / CHANGE_SECONDS);
  const gone = shown === "painted" ? passed : 1 - passed;
  if (gone !== eraserShare) {
    eraserShare = gone;
    const { data } = eraser.image;
    for (let i = 0; i < turns.length; i++) {
      data[i * 4 + 3] = turns[i] < gone ? 255 : 0;
    }
    eraser.ctx.putImageData(eraser.image, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.drawImage(eraser.canvas, 0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

export function clearDrawnPicture() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
}
