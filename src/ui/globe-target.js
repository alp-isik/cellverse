// What a point of the globe means when a town and a mark are both near it. A mark is what everybody sees there: the point of a city
// (see globe-city-buttons.js) or the ring of the shown place. A finger that is a bit off still means the mark, and one that is
// right on Lisbon does not mean Madrid.

import { findMeantTown } from "../place/towns.js";
import { getGlobeSpot } from "../world/globe/globe.js";

// Near the edge of the ball a pixel is a wide strip of land. 1 in the middle, 0 at the edge.
export const LEAST_TO_VIEWER = 0.15;
// So close to the pointer, in CSS pixels, a town counts as meant. A finger hides more than a mouse arrow.
const TOWN_REACH = { mouse: 10, touch: 16 };
// A mark counts this many pixels nearer. A town gets at most 11 for its people (see findMeantTown), so a big town right under
// the finger wins when the mark is 4 pixels or more away, and a village only when it is 9. The mouse shows the name of the mark
// before the click, so there the mark counts more.
const MARK_LEAD = { mouse: 20, touch: 14 };
// So near, the mark wins over every town.
const SURE_PIXELS = 3;
// A press on the name of a city counts as this far from its point: only a big town right under the finger wins.
export const NAME_DISTANCE = 6;

// The place of the last press on the page. The browser of a phone moves the click to a button near the finger, up to 10 pixels
// away, so the place of a click says nothing about a town.
let pressPoint = null;

document.addEventListener(
  "pointerdown",
  (event) => (pressPoint = { x: event.clientX, y: event.clientY }),
  { capture: true },
);

// The point of the page that a click is for.
export function getPressPoint(click) {
  return pressPoint ?? { x: click.clientX, y: click.clientY };
}

// How far a town is from a point of the page, in pixels.
export function getDistanceFrom({ x, y }) {
  return ({ latitude, longitude }) => {
    const spot = getGlobeSpot(latitude, longitude);
    return spot.toViewer < LEAST_TO_VIEWER ? Infinity : Math.hypot(spot.x - x, spot.y - y);
  };
}

export function isRightOn(mark) {
  return mark !== null && mark.distance <= SURE_PIXELS;
}

// The town that is meant, or null. mark: the nearest one, { distance }, or null. pointerType: as in a pointer event.
export function findTownAt(towns, point, mark, pointerType) {
  if (isRightOn(mark)) {
    return null;
  }
  // A pen is as exact as a mouse.
  const kind = pointerType === "touch" ? "touch" : "mouse";
  const markScore = mark === null ? Infinity : mark.distance - MARK_LEAD[kind];
  return findMeantTown(towns, getDistanceFrom(point), TOWN_REACH[kind], markScore);
}
