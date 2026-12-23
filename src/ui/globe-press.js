// A press anywhere on the globe: near the point of a city, or on the ring of the shown place, it flies there. Other land has no
// postcard yet, and says so (see empty-land.js). The cities have buttons of their own (see globe-city-buttons.js): a press on one
// comes here only when the browser of a phone moved it there from farther away. A press that turns, stops or zooms the globe does
// nothing, and so does one that closes the menu or the search.

import {
  isGlobeChosen,
  isGlobeMoving,
  isGlobeShown,
  isGlobeZooming,
} from "../world/globe/globe.js";
import { noteEmptyLand } from "./empty-land.js";
import { findMarkAt, getPressPoint } from "./globe-city-buttons.js";
import { wasLastPressADrag } from "./globe-drag.js";
import { isPageZoomed } from "./page-zoom.js";
import { clearMessage } from "./top-message.js";

// A longer press is a hand that holds the globe.
const LONGEST_PRESS_MS = 600;
const CONTROLS = "button:not(.globe-city), input, a, .glass";

const menu = document.getElementById("menu");
const citySearch = document.getElementById("city-search");
// The last press: { ms, isForOther }.
let press = null;

function startPress(event) {
  press = {
    ms: event.timeStamp,
    isForOther: isGlobeMoving() || !menu.hidden || !citySearch.hidden,
  };
}

// A click from the keyboard has the detail 0, and only the button of a city gets one.
function isPressOnGlobe(event) {
  return (
    event.detail > 0 &&
    press !== null &&
    !press.isForOther &&
    event.timeStamp - press.ms <= LONGEST_PRESS_MS &&
    isGlobeShown() &&
    isGlobeChosen() &&
    !isGlobeZooming() &&
    !wasLastPressADrag() &&
    !isPageZoomed() &&
    event.target.closest(CONTROLS) === null
  );
}

function handleClick(event) {
  if (!isPressOnGlobe(event)) {
    return;
  }
  // A line at the top is about an older press.
  clearMessage();
  const point = getPressPoint(event);
  const mark = findMarkAt(point);
  if (mark !== null) {
    mark.open();
  } else {
    noteEmptyLand(point);
  }
}

// First of all: later the press has stopped the globe and closed the menu.
document.addEventListener("pointerdown", startPress, { capture: true });
document.addEventListener("click", handleClick);
