// The place card of the Globe view: while the globe shows, the place name, the clock and the weather
// line stand in a dark box in the top right corner, so the middle is free for the Earth (the class
// globe-shown, see globe.js and styles.css). Every line of the card is centered, and both kinds of card
// have the same lines on the same spots. While the page shows the place the browser gave, a house
// stands before the name. Another place (a searched city, or the start place before the browser gave
// one) has a pin there, and the house button after the search icon. On a searched city the house goes
// back to the visitor's own place (see city-search.js). While the browser has nothing saved about the
// place (see canAskForLocation in place.js), the house also shows on the start place: a click asks the
// browser for the location, and then the globe zooms into the place and opens its scene.

import { drawHouse, drawPin } from "./pixel-font.js";
import { askBrowserForLocation, canAskForLocation, hasSavedPlace, place } from "../place/place.js";
import { isGlobeShown, zoomGlobeTo } from "../background/globe/globe.js";

const clockContainer = document.getElementById("clock-container");
const homeButton = document.getElementById("place-home");

function isOwnLocationShown() {
  if (hasSavedPlace() && !place.isSearchedCity) {
    return true;
  }
  return false;
}

// The styles show the house or the pin before the name, and the house button after it (see
// .shows-other-place and .can-ask-location in styles.css).
function showCardIcons() {
  clockContainer.classList.toggle("shows-other-place", !isOwnLocationShown());
  clockContainer.classList.toggle("can-ask-location", canAskForLocation());
}

function zoomIntoOwnPlace() {
  zoomGlobeTo(place.latitude, place.longitude);
}

// On a searched city, city-search.js goes back to the own place first. The answer of the browser comes
// later, so it always finds the own place shown.
function askForOwnPlace() {
  if (!isGlobeShown() || !canAskForLocation()) {
    return;
  }
  askBrowserForLocation(zoomIntoOwnPlace);
}

drawHouse(document.getElementById("place-house"));
drawPin(document.getElementById("place-pin"));
homeButton.addEventListener("click", askForOwnPlace);
showCardIcons();
// The answer of the browser and a searched city come later, so check a few times per second, like
// the place name.
setInterval(showCardIcons, 250);
