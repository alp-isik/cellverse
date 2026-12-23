// "Back to now" in the menu, and key 0: the real date, time, season and weather, and the scene that fits them. It shows when
// anything of that is changed. Its room is always there, so nothing jumps.

import { turnToPlace } from "../../world/globe/globe.js";
import { isShowingNow, showNow } from "../../world/now.js";

const button = document.getElementById("menu-now");

export function goBackToNow() {
  showNow();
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
