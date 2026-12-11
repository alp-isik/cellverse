// The name of the place the clock shows, above the clock, in the pixel font (see pixel-font.js), with a
// magnifier, because a click on it opens the city search (see city-search.js). While a searched city
// shows, a house next to it goes back to the visitor's own place.
// The name changes when the visitor's own place is found or a city is searched (see place.js and
// city-search.js). It is also in #place-text for screen readers.

import { place } from "../place/place.js";
import { drawHouse, drawMagnifier, drawSmallText } from "./pixel-font.js";

const placeButton = document.getElementById("place");
const placeCanvas = document.getElementById("place-pixels");
const placeText = document.getElementById("place-text");
let shownName = null;

// A longer name is cut and ends in "...", so it stays readable on a phone. On a narrow screen, a name
// that is still too wide shrinks to fit (see #place-row in styles.css).
const MAX_SHOWN_NAME_LENGTH = 40;

// The name as the pixel text shows it: the whole name, or the start of a long one with "...".
export function shortenPlaceName(name) {
  // Array.from splits the name into characters, so the cut never splits a character in two.
  const characters = Array.from(name);
  if (characters.length <= MAX_SHOWN_NAME_LENGTH) {
    return name;
  }
  return (
    characters
      .slice(0, MAX_SHOWN_NAME_LENGTH - 3)
      .join("")
      .trimEnd() + "..."
  );
}

// city-search.js calls it at once after a pick, so a screen reader hears the new name when the focus
// goes back to the place name.
export function updatePlaceName() {
  // The canvas is drawn again only when the name changes.
  if (place.name === shownName) {
    return;
  }
  shownName = place.name;
  const shortName = shortenPlaceName(place.name);
  drawSmallText(placeCanvas, shortName);
  // Screen readers get the whole name, and the tooltip too when the name is cut.
  placeText.textContent = place.name;
  if (shortName === place.name) {
    placeButton.title = "Search a city";
  } else {
    placeButton.title = `${place.name}. Search a city`;
  }
}

drawMagnifier(document.getElementById("place-search-icon"));
drawHouse(document.getElementById("place-home-icon"));
updatePlaceName();
// The name comes from the network after the page loads, so check it a few times per second, like the clock.
setInterval(updatePlaceName, 250);
