// The big cities of the Globe view as buttons (see big-cities.js): a dot and a name in the pixel font
// on each city that faces the viewer. A click, a tap, or Enter on a focused city zooms the globe into
// it, then opens its scene the same way as a city from the search (pickCity in city-search.js). The
// buttons are in the Tab order in the order of the list, so a keyboard visitor reaches them too. A
// drag that starts on a city turns the globe, and its click does not open the city (see globe-drag.js).

import { BIG_CITIES } from "../background/globe/big-cities.js";
import {
  getGlobeRadius,
  getGlobeSpot,
  isGlobeZooming,
  setGlobeShown,
  zoomGlobeTo,
} from "../background/globe/globe.js";
import { pickCity } from "./city-search.js";
import { wasLastPressADrag } from "./globe-drag.js";
import { drawSmallText } from "./pixel-font.js";

const cityGroup = document.getElementById("globe-cities");
// On a smaller globe, like on an upright phone, the names would cover each other, so only the dots
// show. A screen reader still reads the names, and the title shows them under the mouse.
const MIN_RADIUS_FOR_NAMES = 100;

// A click from the keyboard has no pointer press, so its detail is 0, and the last drag does not count.
function openCity(event, city) {
  if ((event.detail > 0 && wasLastPressADrag()) || isGlobeZooming()) {
    return;
  }
  zoomGlobeTo(city.latitude, city.longitude, () => {
    pickCity(city);
    setGlobeShown(false);
  });
}

function makeCityButton(city) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "globe-city";
  if (city.labelSide === "left") {
    button.classList.add("label-left");
  }
  const dot = document.createElement("span");
  dot.className = "globe-city-dot";
  const name = document.createElement("canvas");
  name.className = "pixel-text";
  name.setAttribute("aria-hidden", "true");
  drawSmallText(name, city.name);
  const text = document.createElement("span");
  text.className = "visually-hidden";
  text.textContent = `${city.name}, ${city.country}`;
  button.append(dot, name, text);
  button.title = `Go to ${city.name}`;
  button.addEventListener("click", (event) => openCity(event, city));
  cityGroup.append(button);
  return button;
}

const cityButtons = BIG_CITIES.map(makeCityButton);

// Puts each button on its city, and hides the ones on the far side of the Earth. While the globe
// zooms, all of them hide. Runs after each drawing of the globe (see main.js).
export function placeCityButtons() {
  const isZooming = isGlobeZooming();
  cityGroup.classList.toggle("only-dots", getGlobeRadius() < MIN_RADIUS_FOR_NAMES);
  BIG_CITIES.forEach((city, index) => {
    const button = cityButtons[index];
    const spot = getGlobeSpot(city.latitude, city.longitude);
    button.hidden = isZooming || !spot.isFront;
    if (button.hidden) {
      return;
    }
    // Rounded, so a still globe does not set the place again in each frame.
    const x = `${Math.round(spot.x)}px`;
    const y = `${Math.round(spot.y)}px`;
    if (button.style.getPropertyValue("--x") !== x || button.style.getPropertyValue("--y") !== y) {
      button.style.setProperty("--x", x);
      button.style.setProperty("--y", y);
    }
  });
}
