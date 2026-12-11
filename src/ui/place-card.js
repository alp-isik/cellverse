// The place card of the Globe view: while the globe shows, the place name, the clock and the weather
// line stand in a dark box in the top right corner, so the middle is free for the Earth (the class
// globe-shown, see globe.js and styles.css). This file draws the top of the card and the "Use my
// location" button. While the page shows the place the browser gave, the card has the title "Your
// location" with a house. Another place (a searched city, or the start place before the browser gave
// one) has no title, but a pin before its place name, like "Oslo, Norway", so the name is not said
// twice. The button shows only while the browser has nothing saved about the place (see
// canAskForLocation in place.js): a click asks the browser for the location, and then the globe zooms
// into the place and opens its scene.

import { drawHouse, drawPin, drawSmallText } from "./pixel-font.js";
import { askBrowserForLocation, canAskForLocation, hasSavedPlace, place } from "../place/place.js";
import { zoomGlobeTo } from "../background/globe/globe.js";

const clockContainer = document.getElementById("clock-container");
const locateButton = document.getElementById("place-locate");

function isOwnLocationShown() {
  if (hasSavedPlace() && !place.isSearchedCity) {
    return true;
  }
  return false;
}

// The styles show the title or the pin (see .shows-other-place in styles.css).
function showCardTop() {
  clockContainer.classList.toggle("shows-other-place", !isOwnLocationShown());
}

function showLocateButton() {
  locateButton.hidden = !canAskForLocation();
}

function zoomIntoOwnPlace() {
  zoomGlobeTo(place.latitude, place.longitude);
}

drawHouse(document.getElementById("place-card-icon"));
drawSmallText(document.getElementById("place-card-title-pixels"), "Your location");
drawPin(document.getElementById("place-pin"));
drawSmallText(document.getElementById("place-locate-pixels"), "Use my location");
locateButton.addEventListener("click", () => askBrowserForLocation(zoomIntoOwnPlace));
showCardTop();
showLocateButton();
// The answer of the browser and a searched city come later, so check a few times per second, like
// the place name.
setInterval(() => {
  showCardTop();
  showLocateButton();
}, 250);
