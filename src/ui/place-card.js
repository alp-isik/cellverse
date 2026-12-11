// The place card of the Globe view: while the globe shows, the place name, the clock and the weather
// line stand in a dark box in the top right corner, so the middle is free for the Earth (the class
// globe-shown, see globe.js and styles.css). This file draws the title of the card and the "Use my
// location" button. The title is a house and "Your location" while the page shows the place the
// browser gave, else a pin and the name of the city: a searched city, or the start place before the
// browser gave one. The button shows only while the browser has nothing saved about the place (see
// canAskForLocation in place.js): a click asks the browser for the location, and then the globe zooms
// into the place and opens its scene.

import { drawHouse, drawPin, drawSmallText } from "./pixel-font.js";
import { shortenPlaceName } from "./place-name.js";
import { askBrowserForLocation, canAskForLocation, hasSavedPlace, place } from "../place/place.js";
import { zoomGlobeTo } from "../background/globe/globe.js";

const locateButton = document.getElementById("place-locate");
const titleIcon = document.getElementById("place-card-icon");
const titlePixels = document.getElementById("place-card-title-pixels");
const titleText = document.getElementById("place-card-title-text");

// The icon and the title the card shows now, so they are drawn again only when they change.
let shownTitleKey = null;

function isOwnLocationShown() {
  if (hasSavedPlace() && !place.isSearchedCity) {
    return true;
  }
  return false;
}

// The name of the city alone, like "Tokyo", as the place name under the title has the country too.
function getCityName() {
  if (place.city === null) {
    return shortenPlaceName(place.name);
  }
  return shortenPlaceName(place.city.name);
}

function showCardTitle() {
  const isOwnLocation = isOwnLocationShown();
  const title = isOwnLocation ? "Your location" : getCityName();
  const titleKey = `${isOwnLocation} ${title}`;
  if (titleKey === shownTitleKey) {
    return;
  }
  shownTitleKey = titleKey;
  if (isOwnLocation) {
    drawHouse(titleIcon);
  } else {
    drawPin(titleIcon);
  }
  drawSmallText(titlePixels, title);
  titleText.textContent = title;
}

function showLocateButton() {
  locateButton.hidden = !canAskForLocation();
}

function zoomIntoOwnPlace() {
  zoomGlobeTo(place.latitude, place.longitude);
}

drawSmallText(document.getElementById("place-locate-pixels"), "Use my location");
locateButton.addEventListener("click", () => askBrowserForLocation(zoomIntoOwnPlace));
showCardTitle();
showLocateButton();
// The answer of the browser and a searched city come later, so check a few times per second, like
// the place name.
setInterval(() => {
  showCardTitle();
  showLocateButton();
}, 250);
