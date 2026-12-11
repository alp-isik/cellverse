// The View tab of the panel (see panel.js): the view (the scene, or the Globe view, see globe.js) and
// the tour of the camera (see camera.js). The keys are in panel.js: V opens the tab, then Up and Down
// switch the view, and Left and Right step through the Tour row.

import { setTestValue } from "../../core/test-values.js";
import { getTourSpeed, isTourMode } from "../../background/world/camera.js";
import { isGlobeChosen, setGlobeShown } from "../../background/globe/globe.js";
import { isEditMode } from "../edit.js";

const tourButtons = document.querySelectorAll("[data-tour]");
const viewButtons = document.querySelectorAll("[data-view]");

// In tour mode (?tour=slow or ?tour=fast in the address), the camera glides around the whole world
// (see camera.js). tourSpeed "paused" stops it where it is, and "" ends the tour.
// The tour does not change the day speed.
function setTour(tourSpeed) {
  if (tourSpeed === "") {
    setTestValue("tour", null);
  } else {
    setTestValue("tour", tourSpeed);
  }
  showViewButtons();
}

// The tour in the Tour row now: "" for no tour.
function getActiveTour() {
  const tourSpeed = getTourSpeed();
  if (tourSpeed === null) {
    return "";
  }
  return tourSpeed;
}

// Left and Right in the View tab: the tour before or after the picked one in the Tour row, around at
// the ends.
export function stepTour(step) {
  const speeds = [...tourButtons].map((button) => button.dataset.tour);
  const index = speeds.indexOf(getActiveTour());
  setTour(speeds[(index + step + speeds.length) % speeds.length]);
}

// The View row and key G: the scene, or the Globe view (see globe.js).
function setView(view) {
  setGlobeShown(view === "globe");
  showViewButtons();
}

// It flips the visitor's pick, not the view on the screen: the edit mode always shows the scene.
export function toggleGlobe() {
  setView(isGlobeChosen() ? "scene" : "globe");
}

// Key T: starts a slow tour, or ends the tour.
export function toggleTour() {
  if (isTourMode()) {
    setTour("");
  } else {
    setTour("slow");
  }
}

// Lights the picked button of each row. The view can change outside the panel, like after a click on a
// city of the globe, so this runs 5 times per second too (see panel.js). The View row follows the
// pick at once, also while the way to the picked view still runs (see globe-transition.js). The edit
// mode always shows the scene.
export function showViewButtons() {
  const activeTour = getActiveTour();
  tourButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.tour === activeTour));
  });
  const activeView = isGlobeChosen() && !isEditMode() ? "globe" : "scene";
  viewButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.view === activeView));
  });
}

// Makes the buttons of the View tab work.
export function startViewTab() {
  tourButtons.forEach((button) => {
    button.addEventListener("click", () => setTour(button.dataset.tour));
  });
  viewButtons.forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });
}
