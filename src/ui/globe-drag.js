// A drag with the mouse, a finger or a pen turns the globe in the Globe view (see globe.js). A drag
// that starts on the panel, the place name or another control is left to that control.

import { canvas } from "../background/drawing/canvas.js";
import { isGlobeShown, turnGlobeBy } from "../background/globe/globe.js";
import { isEditMode } from "./edit.js";

let lastPointer = null;

export function isDraggingGlobe() {
  return lastPointer !== null;
}

// How many screen pixels make one canvas pixel. The canvas covers the window (object-fit: cover).
function getScreenPixelsPerCanvasPixel() {
  return Math.max(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
}

function startDrag(event) {
  if (!isGlobeShown() || isEditMode() || event.button !== 0) {
    return;
  }
  if (event.target.closest("button, input, select, a, #panel, #place-area, #rotate-hint")) {
    return;
  }
  lastPointer = { x: event.clientX, y: event.clientY };
}

function moveDrag(event) {
  if (lastPointer === null) {
    return;
  }
  const scale = getScreenPixelsPerCanvasPixel();
  turnGlobeBy((event.clientX - lastPointer.x) / scale, (event.clientY - lastPointer.y) / scale);
  lastPointer = { x: event.clientX, y: event.clientY };
}

function endDrag() {
  lastPointer = null;
}

document.addEventListener("pointerdown", startDrag);
document.addEventListener("pointermove", moveDrag);
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
