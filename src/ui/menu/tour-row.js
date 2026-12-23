// The Tour row behind More, and key T: the tour through the scenes and the seasons of the place (see world/camera.js and
// ui/scene-switch.js). Opening the globe ends the tour.

import { pickTestValue } from "../../core/test-values.js";
import { getTourSpeed, isTourMode } from "../../world/camera.js";

const tourButtons = document.querySelectorAll("[data-tour]");

// "slow", "fast", or "" for no tour. The tour does not change the speed of the day.
function setTour(tourSpeed) {
  pickTestValue("tour", tourSpeed === "" ? null : tourSpeed);
  showTourRow();
}

export function toggleTour() {
  setTour(isTourMode() ? "" : "slow");
}

export function endTour() {
  if (isTourMode()) {
    setTour("");
  }
}

// The tour can end outside the row too, so this runs 5 times a second while the menu is open (see menu.js).
export function showTourRow() {
  const speed = getTourSpeed();
  // A paused tour (?tour=paused, or less motion in the system) does not move.
  const picked = speed === null || speed === "paused" ? "" : speed;
  tourButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.tour === picked));
  });
}

export function startTourRow() {
  tourButtons.forEach((button) => {
    button.addEventListener("click", () => setTour(button.dataset.tour));
  });
}
