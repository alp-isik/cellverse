// The big cities of the Globe view as buttons (see big-cities.js): a dot and a name in the pixel font
// on each city that faces the viewer. A click, a tap, or Enter on a focused city zooms the globe into
// it and opens its scene (zoomGlobeTo), with the city picked the same way as a city from the search
// (pickCity in city-search.js). The buttons are in the Tab order in the order of the list, so a
// keyboard visitor reaches them too. A drag that starts on a city turns the globe, and its click does
// not open the city (see globe-drag.js).

import { BIG_CITIES } from "../world/globe/big-cities.js";
import { getGlobeSpot, isGlobeZooming, zoomGlobeTo } from "../world/globe/globe.js";
import { getCoverScale } from "../world/drawing/canvas.js";
import { getGlobeRadius } from "../world/globe/globe-picture.js";
import { pickCity } from "./city-search.js";
import { wasLastPressADrag } from "./globe-drag.js";
import { drawSmallText } from "./pixel-font.js";

const cityGroup = document.getElementById("globe-cities");
// On a smaller globe, like on an upright phone, the names would cover each other, so only the dots
// show. A screen reader still reads the names, and the title shows them under the mouse.
const MIN_RADIUS_FOR_NAMES = 100;
// At the edge of the ball the cities crowd in a thin line. There a city hides already (see toViewer in globe-math.js).
const EDGE = 0.1;

function isInside(box, x, y) {
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

// The touch areas of near cities overlap, like London and Paris on a phone, and the browser gives the
// click to the button on top. So of all the buttons under the pointer, the one with the nearest dot
// counts.
function findPressedCity(event, clickedCity) {
  let pressedCity = clickedCity;
  let shortestDistance = Infinity;
  BIG_CITIES.forEach((city, index) => {
    const button = cityButtons[index];
    if (button.hidden || !isInside(button.getBoundingClientRect(), event.clientX, event.clientY)) {
      return;
    }
    const spot = getGlobeSpot(city.latitude, city.longitude);
    const distance = Math.hypot(spot.x - event.clientX, spot.y - event.clientY);
    if (distance < shortestDistance) {
      shortestDistance = distance;
      pressedCity = city;
    }
  });
  return pressedCity;
}

// A click from the keyboard has no pointer press, so its detail is 0: the last drag does not count,
// and neither does the place of the pointer.
function openCity(event, clickedCity) {
  const isPointerClick = event.detail > 0;
  if ((isPointerClick && wasLastPressADrag()) || isGlobeZooming()) {
    return;
  }
  const city = isPointerClick ? findPressedCity(event, clickedCity) : clickedCity;
  zoomGlobeTo(city.latitude, city.longitude, () => pickCity(city));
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

// The biggest cities keep their names first, when two names would cover each other.
const biggestFirst = BIG_CITIES.map((city, index) => {
  const { width, height } = cityButtons[index].querySelector(".pixel-text");
  return { city, button: cityButtons[index], name: { width, height } };
}).sort((a, b) => b.city.population - a.city.population);

function isOverlap(a, b) {
  if (a.right <= b.left || b.right <= a.left) {
    return false;
  }
  if (a.bottom <= b.top || b.bottom <= a.top) {
    return false;
  }
  return true;
}

// Where the dot and the name of a city stand, in fine pixels like in globe.css: a dot of 3 with a ring of 1, a gap of 2,
// and the name. They are worked out, because to measure them the browser would lay out the page in every frame.
const DOT_REACH = 2.5;
const NAME_START = 3.5;

function getBoxes({ x, y }, { city, name }) {
  const fine = getCoverScale();
  const side = city.labelSide === "left" ? -1 : 1;
  const near = x + side * NAME_START * fine;
  const far = near + side * name.width * fine;
  const half = (name.height / 2) * fine;
  const reach = DOT_REACH * fine;
  return {
    dot: { left: x - reach, right: x + reach, top: y - reach, bottom: y + reach },
    name: {
      left: Math.min(near, far),
      right: Math.max(near, far),
      top: y - half,
      bottom: y + half,
    },
  };
}

// Near the edge of the globe the cities crowd together, so a name can cover another one, or the dot of another city. Then
// the city shows only its dot.
function hideCoveredNames(spots) {
  const shown = biggestFirst.filter(({ button }) => !button.hidden);
  const boxes = shown.map((item) => getBoxes(spots.get(item.city), item));
  const kept = [];
  shown.forEach(({ button }, index) => {
    const { name } = boxes[index];
    const isCovering =
      kept.some((other) => isOverlap(name, other)) ||
      boxes.some(({ dot }, other) => other !== index && isOverlap(name, dot));
    button.classList.toggle("name-covered", isCovering);
    if (!isCovering) {
      kept.push(name);
    }
  });
}

// Puts each button on its city, and hides the ones on the far side of the Earth and the names that
// would cover a bigger city's name. While the globe zooms, all of them hide. Runs after each drawing
// of the globe (see frame-loop.js).
export function placeCityButtons() {
  const isZooming = isGlobeZooming();
  const isOnlyDots = getGlobeRadius() < MIN_RADIUS_FOR_NAMES;
  let isChanged = cityGroup.classList.contains("only-dots") !== isOnlyDots;
  cityGroup.classList.toggle("only-dots", isOnlyDots);
  const spots = new Map();
  BIG_CITIES.forEach((city, index) => {
    const button = cityButtons[index];
    const spot = getGlobeSpot(city.latitude, city.longitude);
    spots.set(city, spot);
    const isHidden = isZooming || spot.toViewer < EDGE;
    if (button.hidden !== isHidden) {
      button.hidden = isHidden;
      isChanged = true;
    }
    if (isHidden) {
      return;
    }
    // Rounded, so a still globe does not set the place again in each frame.
    const x = `${Math.round(spot.x)}px`;
    const y = `${Math.round(spot.y)}px`;
    if (button.style.getPropertyValue("--x") !== x || button.style.getPropertyValue("--y") !== y) {
      button.style.setProperty("--x", x);
      button.style.setProperty("--y", y);
      isChanged = true;
    }
  });
  if (isChanged && !isOnlyDots) {
    hideCoveredNames(spots);
  }
}
