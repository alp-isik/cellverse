// The round button from the place up to the globe, and on the globe back down to the place. The key G does the same (see
// menu/menu.js).

import { isGlobeChosen } from "../world/globe/globe.js";
import { toggleView } from "./menu/menu.js";

const button = document.getElementById("globe-button");

// The view can change elsewhere too, like with a click on a city of the globe.
function showGlobeButton() {
  const name = isGlobeChosen() ? "Down to the place" : "Up to the globe";
  if (button.getAttribute("aria-label") !== name) {
    button.setAttribute("aria-label", name);
    button.classList.toggle("goes-back", isGlobeChosen());
  }
}

button.addEventListener("click", () => {
  toggleView();
  showGlobeButton();
});
showGlobeButton();
setInterval(showGlobeButton, 200);
