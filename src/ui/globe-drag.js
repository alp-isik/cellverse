// A drag with the mouse, a finger or a pen turns the globe in the Globe view (see globe.js). A drag
// that starts on the panel, the place name or another control is left to that control.

import { isGlobeShown, turnGlobeBy } from "../background/globe/globe.js";
import { isEditMode } from "./edit.js";

let lastPointer = null;

export function isDraggingGlobe() {
  return lastPointer !== null;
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
  turnGlobeBy(event.clientX - lastPointer.x, event.clientY - lastPointer.y);
  lastPointer = { x: event.clientX, y: event.clientY };
}

function endDrag() {
  lastPointer = null;
}

document.addEventListener("pointerdown", startDrag);
document.addEventListener("pointermove", moveDrag);
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
