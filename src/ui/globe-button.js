// The round button beside the menu button: out of the place to the globe, and on the globe back into the place. The Globe
// and Scene tabs and the key G do the same (see menu/menu.js). It rests with the menu button (see menu/menu-rest.js).

import { isGlobeChosen } from "../world/globe/globe.js";
import { toggleView } from "./menu/menu.js";

const button = document.getElementById("globe-button");

// The view can change elsewhere too, like with a click on a city of the globe.
function showGlobeButton() {
  const name = isGlobeChosen() ? "Back to the place" : "Out to the globe";
  if (button.getAttribute("aria-label") !== name) {
    button.setAttribute("aria-label", name);
    button.title = `${name} (G)`;
    button.classList.toggle("goes-back", isGlobeChosen());
  }
}

button.addEventListener("click", () => {
  toggleView();
  showGlobeButton();
});
showGlobeButton();
setInterval(showGlobeButton, 200);
