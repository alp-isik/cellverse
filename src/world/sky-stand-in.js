// While the first painting is on its way, only the sky of the hour stands on #background. When the painting is there, on its
// canvas under it, the sky goes softly.

import { getTestValue } from "../core/test-values.js";
import { HEIGHT, WIDTH, ctx } from "./drawing/canvas.js";

const LEAVE_SECONDS = 0.5;

let isStanding = false;
// The real time when it began to go, or null.
let leftAt = null;

export function noteSkyStandsIn() {
  isStanding = true;
  leftAt = null;
}

// Makes #background clear over the painting: at once, or softly while the sky still stands there. Call it in each frame.
// ?art=fine shows the finished picture, with no step on the way.
export function clearOverPainting(realTime, isAtOnce) {
  if (!isStanding || isAtOnce || getTestValue("art") === "fine") {
    isStanding = false;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    return;
  }
  leftAt ??= realTime;
  const gone = Math.min(1, (realTime - leftAt) / LEAVE_SECONDS);
  isStanding = gone < 1;
  // Each frame takes a bit more of what is left.
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = gone;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}
