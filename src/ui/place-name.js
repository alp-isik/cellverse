// The name of the place the clock shows, above the clock, in the pixel font (see pixel-font.js), with a
// magnifier, because a click on it opens the city search (see city-search.js). While a searched city
// shows, a house next to it goes back to the visitor's own place.
// The name changes when the visitor's own place is found or a city is searched (see sun.js and
// city-search.js). It is also in #place-text for screen readers.

import { place } from "../background/sky/sun.js";
import { drawHouse, drawMagnifier, drawSmallText } from "./pixel-font.js";

const placeCanvas = document.getElementById("place-pixels");
const placeText = document.getElementById("place-text");
let shownName = null;

function updatePlaceName() {
  // The canvas is drawn again only when the name changes.
  if (place.name === shownName) {
    return;
  }
  shownName = place.name;
  drawSmallText(placeCanvas, place.name);
  placeText.textContent = place.name;
}

drawMagnifier(document.getElementById("place-search-icon"));
drawHouse(document.getElementById("place-home-icon"));
updatePlaceName();
// The name comes from the network after the page loads, so check it a few times per second, like the clock.
setInterval(updatePlaceName, 250);
