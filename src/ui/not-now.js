// "Not now · Back to now" in the title: the page shows a picked hour, season or weather, so nobody reads it as the real one. A
// press goes back. It hides while the menu is open, which has its own Back to now.

import { isMomentOfNow } from "../world/now.js";
import { goBackToNow } from "./menu/back-to-now.js";
import { addTitlePart } from "./title-extra.js";

const menu = document.getElementById("menu");

const button = document.createElement("button");
button.type = "button";
button.id = "not-now";
button.textContent = "Not now · Back to now";
button.addEventListener("click", (event) => {
  goBackToNow();
  // The button goes. The focus of a keyboard (a click with detail 0) stays in the title.
  if (event.detail === 0) {
    document.getElementById("place").focus({ preventScroll: true });
  }
});

addTitlePart({ order: 1, element: button, isWanted: () => menu.hidden && !isMomentOfNow() });
