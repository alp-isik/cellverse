// A drag with the mouse, a finger or a pen turns the globe in the Globe view (see globe.js). A drag
// that starts on the menu, the title or another control is left to that control. A drag
// may start on a city of the globe (see globe-city-buttons.js): it turns the globe, and the click at
// its end does not open the city. A press that moves less than DRAG_THRESHOLD_PIXELS is a click, not
// a drag, so a shaky hand still opens a city.

import { holdGlobe, isGlobeShown, releaseGlobe, dragGlobe } from "../world/globe/globe.js";
import { isPageZoomed } from "./page-zoom.js";

const DRAG_THRESHOLD_PIXELS = 5;

// The pointer that drags, with where it went down and its last place. A second finger
// ends the drag, and the 2 of them zoom (see globe-zoom-input.js).
let lastPointer = null;
// True when the last press moved more than the threshold, so its click is not a click on a city.
let wasDrag = false;

export function isDraggingGlobe() {
  return lastPointer !== null;
}

// True when the last press of a pointer was a drag (see globe-city-buttons.js).
export function wasLastPressADrag() {
  return wasDrag;
}

function startDrag(event) {
  if (lastPointer !== null) {
    lastPointer = null;
    // No finger of a zoom opens a city.
    wasDrag = true;
    return;
  }
  if (!isGlobeShown() || event.button !== 0 || !event.isPrimary) {
    return;
  }
  const isOnCity = event.target.closest(".globe-city") !== null;
  const isOnControl =
    event.target.closest("button, input, a, #menu, #city-search, #rotate-hint") !== null;
  if (isOnControl && !isOnCity) {
    return;
  }
  wasDrag = false;
  // The finger moves the page.
  if (event.pointerType === "touch" && isPageZoomed()) {
    return;
  }
  lastPointer = {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    x: event.clientX,
    y: event.clientY,
  };
  holdGlobe();
}

function moveDrag(event) {
  if (lastPointer === null || event.pointerId !== lastPointer.id) {
    return;
  }
  if (!wasDrag) {
    const distance = Math.hypot(
      event.clientX - lastPointer.startX,
      event.clientY - lastPointer.startY,
    );
    if (distance < DRAG_THRESHOLD_PIXELS) {
      return;
    }
    wasDrag = true;
  }
  dragGlobe(lastPointer, { x: event.clientX, y: event.clientY }, event.timeStamp);
  lastPointer.x = event.clientX;
  lastPointer.y = event.clientY;
}

function endDrag(event) {
  if (lastPointer !== null && event.pointerId === lastPointer.id) {
    lastPointer = null;
    releaseGlobe(event.timeStamp);
  }
}

document.addEventListener("pointerdown", startDrag);
document.addEventListener("pointermove", moveDrag);
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
