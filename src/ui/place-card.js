// The "Your place" card of the Globe view: while the globe shows, the place name, the clock and the
// weather line stand in a dark box in the top right corner, so the middle is free for the Earth (the
// class globe-shown, see globe.js and styles.css). This file draws the title of the card and the "Use
// my location" button. The button shows only while the browser has nothing saved about the place (see
// canAskForLocation in place.js): a click asks the browser for the location, and then the globe zooms
// into the place and opens its scene.

import { drawSmallText } from "./pixel-font.js";
import { askBrowserForLocation, canAskForLocation, place } from "../place/place.js";
import { setGlobeShown, zoomGlobeTo } from "../background/globe/globe.js";

const locateButton = document.getElementById("place-locate");

function showLocateButton() {
  locateButton.hidden = !canAskForLocation();
}

function zoomIntoOwnPlace() {
  zoomGlobeTo(place.latitude, place.longitude, () => setGlobeShown(false));
}

drawSmallText(document.getElementById("place-card-title-pixels"), "Your place");
drawSmallText(document.getElementById("place-locate-pixels"), "Use my location");
locateButton.addEventListener("click", () => askBrowserForLocation(zoomIntoOwnPlace));
showLocateButton();
// The answer of the browser comes later, so check a few times per second, like the place name.
setInterval(showLocateButton, 250);
