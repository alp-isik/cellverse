// The change between a drawn scene and a painted one. The drawn world is on #background, and a painted view lies on a
// canvas under it (see painted/painted-pictures.js). So #background gets clear, or full again, and the other picture shows
// through: a soft fade, because 2 pictures with other shapes make no sense in pieces.

import { easeInOut } from "../core/math.js";
import { HEIGHT, WIDTH, ctx } from "./drawing/canvas.js";

const CHANGE_SECONDS = 1.2;

// What shows: "drawn", "painted", or null before the first picture.
let shown = null;
// The real time the change began, or null while none runs.
let startTime = null;

// Tells what shows from now on. A change begins when it is another one than before. canChange: false for a plain cut.
export function showKind(kind, realTime, canChange) {
  if (kind !== shown) {
    const isFirst = shown === null;
    shown = kind;
    startTime = isFirst || !canChange ? null : realTime;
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

// Makes the drawn picture as clear as it should be now.
export function fadeDrawnPicture(realTime) {
  const passed = easeInOut(Math.min(1, (realTime - startTime) / CHANGE_SECONDS));
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = shown === "painted" ? passed : 1 - passed;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

export function clearDrawnPicture() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
}
