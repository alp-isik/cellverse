// A drag with the mouse, a finger or a pen turns the globe in the Globe view (see globe.js). A drag
// that starts on the panel, the place name or another control is left to that control.

import { isGlobeShown, turnGlobeBy } from "../background/globe/globe.js";

// The pointer that drags, with its last place. A second finger (to zoom) does not turn the globe.
let lastPointer = null;

export function isDraggingGlobe() {
  return lastPointer !== null;
}

function startDrag(event) {
  if (!isGlobeShown() || event.button !== 0 || lastPointer !== null) {
    return;
  }
  if (event.target.closest("button, input, select, a, #panel, #place-area, #rotate-hint")) {
    return;
  }
  lastPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
}

function moveDrag(event) {
  if (lastPointer === null || event.pointerId !== lastPointer.id) {
    return;
  }
  turnGlobeBy(event.clientX - lastPointer.x, event.clientY - lastPointer.y);
  lastPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
}

function endDrag(event) {
  if (lastPointer !== null && event.pointerId === lastPointer.id) {
    lastPointer = null;
  }
}

document.addEventListener("pointerdown", startDrag);
document.addEventListener("pointermove", moveDrag);
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
