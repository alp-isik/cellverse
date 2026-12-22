// The name of the place for a screen reader and the tooltip. The title draws it (see title.js), and a click on it opens
// the city search (see city-search.js). The name changes when the visitor's own place is found or a city is searched
// (see place.js and city-search.js).

import { place } from "../place/place.js";

const placeButton = document.getElementById("place");
const placeText = document.getElementById("place-text");
let shownName = null;

// A longer name is cut and ends in "...", so the title stays short.
const MAX_SHOWN_NAME_LENGTH = 40;

// The name as the title shows it: the whole name, or the start of a long one with "...".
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
  if (place.name === shownName) {
    return;
  }
  shownName = place.name;
  // Screen readers get the whole name, and the tooltip too when the name is cut.
  placeText.textContent = place.name;
  if (shortenPlaceName(place.name) === place.name) {
    placeButton.title = "Search a city";
  } else {
    placeButton.title = `${place.name}. Search a city`;
  }
}

updatePlaceName();
// The name comes from the network after the page loads, so check it a few times per second, like the clock.
setInterval(updatePlaceName, 250);
