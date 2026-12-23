// The mouse wheel, 2 fingers and the keys + and - bring the globe nearer (see globe-zoom.js). As near as it goes, it stops.
// After a short rest, one more scroll or spread of the fingers goes down into the city under the pointer, like a click on
// it. Ctrl and the wheel stay the zoom of the browser, and so does a pinch on a touchpad: the browser sends it as the same.

import { isGlobeShown, isGlobeZooming, pinchGlobe, zoomGlobe } from "../world/globe/globe.js";
import { addDescentPush, forgetDescentPush } from "./globe-descent.js";
import { noteEmptyLand } from "./empty-land.js";
import { openCityNear } from "./globe-city-buttons.js";
import { isPageZoomed } from "./page-zoom.js";

// About 7 clicks of a mouse wheel go from the whole Earth to the nearest.
const DOUBLINGS_PER_PIXEL = 0.003;
// One event of a fast wheel does not go farther than this.
const MOST_DOUBLINGS_PER_EVENT = 0.6;
// Some browsers count the wheel in lines or in pages.
const PIXELS_PER_LINE = 33;
const KEY_DOUBLINGS = 0.5;
// Two fingers closer than this, in CSS pixels, count as this far apart, so they do not make the globe race.
const NEAREST_FINGERS = 40;

// The fingers on the globe, by their pointer id: { x, y }.
const fingers = new Map();

function isOnControl(target) {
  return target.closest("#menu, #city-search, #rotate-hint") !== null;
}

function getWheelPixels(event) {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    return event.deltaY * PIXELS_PER_LINE;
  }
  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    return event.deltaY * window.innerHeight;
  }
  return event.deltaY;
}

// True when the push went down into a city. ms: the time of the event.
function goDownIntoCity(doublings, point, ms) {
  if (!addDescentPush(doublings, ms)) {
    return false;
  }
  forgetDescentPush();
  if (openCityNear(point)) {
    return true;
  }
  noteEmptyLand(point);
  return false;
}

function handleWheel(event) {
  if (event.ctrlKey || !isGlobeShown() || isOnControl(event.target)) {
    return;
  }
  event.preventDefault();
  if (isGlobeZooming() || event.deltaY === 0) {
    return;
  }
  const wanted = -getWheelPixels(event) * DOUBLINGS_PER_PIXEL;
  const doublings = Math.min(MOST_DOUBLINGS_PER_EVENT, Math.max(-MOST_DOUBLINGS_PER_EVENT, wanted));
  const point = { x: event.clientX, y: event.clientY };
  if (!goDownIntoCity(doublings, point, event.timeStamp)) {
    zoomGlobe(doublings, point);
  }
}

// The point between the 2 fingers, and how far apart they are.
function getPinch() {
  const [a, b] = [...fingers.values()];
  return {
    point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    apart: Math.max(NEAREST_FINGERS, Math.hypot(a.x - b.x, a.y - b.y)),
  };
}

function addFinger(event) {
  // In a zoomed page, 2 fingers zoom the page.
  if (event.pointerType !== "touch" || isPageZoomed()) {
    return;
  }
  if (isGlobeShown() && !isOnControl(event.target)) {
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }
}

function moveFinger(event) {
  if (!fingers.has(event.pointerId)) {
    return;
  }
  const before = fingers.size === 2 ? getPinch() : null;
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (before === null || isGlobeZooming() || !isGlobeShown()) {
    return;
  }
  const after = getPinch();
  const doublings = Math.log2(after.apart / before.apart);
  if (!goDownIntoCity(doublings, after.point, event.timeStamp)) {
    pinchGlobe(doublings, before.point, after.point);
  }
}

function removeFinger(event) {
  fingers.delete(event.pointerId);
}

// The keys + and - (see menu/menu.js). They zoom on the middle of the globe, and never go down into a city: Enter does.
// direction: 1 is nearer, -1 is farther away.
export function zoomGlobeWithKey(direction) {
  zoomGlobe(direction * KEY_DOUBLINGS, null);
}

document.addEventListener("wheel", handleWheel, { passive: false });
document.addEventListener("pointerdown", addFinger);
document.addEventListener("pointermove", moveFinger);
document.addEventListener("pointerup", removeFinger);
document.addEventListener("pointercancel", removeFinger);
