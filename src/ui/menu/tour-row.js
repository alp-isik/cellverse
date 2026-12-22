// The Tour row of the Scene tab (see world-tab.js): the tour through the scenes of the place (see camera.js). The keys
// are in menu.js: T starts a slow tour or ends it. The globe hides the row, and opening the globe
// ends the tour.

import { setTestValue } from "../../core/test-values.js";
import { getTourSpeed, isTourMode } from "../../world/camera.js";

const tourButtons = document.querySelectorAll("[data-tour]");

// In tour mode (?tour=slow or ?tour=fast in the address), each scene of the place shows in turn
// (see camera.js). tourSpeed "paused" stops it where it is, and "" ends the tour.
// The tour does not change the day speed.
function setTour(tourSpeed) {
  if (tourSpeed === "") {
    setTestValue("tour", null);
  } else {
    setTestValue("tour", tourSpeed);
  }
  showTourButtons();
}

// The tour in the Tour row now: "" for no tour.
function getActiveTour() {
  const tourSpeed = getTourSpeed();
  if (tourSpeed === null) {
    return "";
  }
  return tourSpeed;
}

// Key T: starts a slow tour, or ends the tour.
export function toggleTour() {
  if (isTourMode()) {
    setTour("");
  } else {
    setTour("slow");
  }
}

export function endTour() {
  if (isTourMode()) {
    setTour("");
  }
}

// Lights the picked tour. The tour can end outside the row, like after the Now button, so this runs
// 5 times per second too (see menu.js).
export function showTourButtons() {
  const activeTour = getActiveTour();
  tourButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.tour === activeTour));
  });
}

export function startTourRow() {
  tourButtons.forEach((button) => {
    button.addEventListener("click", () => setTour(button.dataset.tour));
  });
}
