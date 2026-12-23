// "Back to now" in the menu, and key 0: the real date, time, season and weather, and the scene that fits them. It shows when
// anything of that is changed. Its room is always there, so nothing jumps.

import { getTestValue, setTestValue } from "../../core/test-values.js";
import { isRealTime } from "../../core/time.js";
import { dropChosenScene, hasChosenScene } from "../../painted/painted-scenes.js";
import { isTourMode } from "../../world/camera.js";
import { turnToPlace } from "../../world/globe/globe.js";
import { goToRealTime } from "./time-row.js";

const button = document.getElementById("menu-now");
// What the menu picks, and what only an address can change of the weather.
const CHANGES = ["season", "weather", "temperature", "clouds", "wind", "windfrom", "hour", "tour"];

function isShowingNow() {
  const isPicked = ["season", "weather"].some((name) => getTestValue(name) !== null);
  return isRealTime() && !isPicked && !isTourMode() && !hasChosenScene();
}

export function goBackToNow() {
  CHANGES.forEach((name) => setTestValue(name, null));
  dropChosenScene();
  goToRealTime();
  turnToPlace();
}

export function showBackToNow() {
  const isHiding = isShowingNow();
  // The button goes under the finger or the focus: the focus stays in the menu.
  if (isHiding && document.activeElement === button) {
    document.querySelector('[data-jump="now"]').focus({ preventScroll: true });
  }
  button.hidden = isHiding;
}

export function startBackToNow(showMenu) {
  button.addEventListener("click", () => {
    goBackToNow();
    showMenu();
  });
}
