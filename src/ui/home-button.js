// The house button after the place name. It shows on every place, in the scene and in the place card
// of the Globe view. While the page shows the place the browser gave, the house is lit and says "You
// are here", and a click on it does nothing. On another place it says "Go to my location": on a
// searched city it goes back to the visitor's own place (see city-search.js). While the browser has
// nothing saved about the place (see canAskForLocation in place.js), a click on the start place asks
// the browser for the location. Then the page shows the place, and on the globe it zooms into the
// place and opens its scene.

import { askBrowserForLocation, canAskForLocation, hasSavedPlace, place } from "../place/place.js";
import { isGlobeShown, zoomGlobeTo } from "../background/globe/globe.js";

const homeButton = document.getElementById("place-home");
// The name of the house button for a screen reader.
const homeButtonName = homeButton.querySelector(".visually-hidden");

function isOwnLocationShown() {
  if (hasSavedPlace() && !place.isSearchedCity) {
    return true;
  }
  return false;
}

// At home the house is the current location (aria-current), not a button that is on or off
// (aria-pressed): a click does not turn it off. Its look is in styles.css.
function showHomeButton() {
  const isHome = isOwnLocationShown();
  const name = isHome ? "You are here" : "Go to my location";
  if (homeButton.title !== name) {
    homeButton.title = name;
    homeButtonName.textContent = name;
  }
  if (isHome) {
    homeButton.setAttribute("aria-current", "location");
  } else {
    homeButton.removeAttribute("aria-current");
  }
}

// In the scene the page shows the place at once (see askBrowserForLocation in place.js).
function zoomIntoOwnPlace() {
  if (!isGlobeShown()) {
    return;
  }
  zoomGlobeTo(place.latitude, place.longitude);
}

// On a searched city, city-search.js goes back to the own place first. The answer of the browser comes
// later, so it always finds the own place shown. At home, and after a "no" to the location question,
// it asks nothing.
function askForOwnPlace() {
  if (!canAskForLocation()) {
    return;
  }
  askBrowserForLocation(zoomIntoOwnPlace);
}

homeButton.addEventListener("click", askForOwnPlace);
showHomeButton();
// The answer of the browser and a searched city come later, so check a few times per second, like
// the place name.
setInterval(showHomeButton, 250);
