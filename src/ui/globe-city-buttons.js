// The cities of the Globe view as buttons: a point and a name on each city with paintings of its own (see place/start-city.js) that
// faces the viewer. A click, a tap, or Enter on a focused city zooms the globe into it and opens its scene (zoomGlobeTo), with the
// city picked the same way as a city from the search (pickCity in city-search.js). The buttons are in the Tab order in the order
// of the list, so a keyboard visitor reaches them too. A drag that starts on a city turns the globe, and its click does not open
// the city (see globe-drag.js).

import { START_CITIES } from "../place/start-city.js";
import { place } from "../place/place.js";
import { getGlobeBall, getGlobeSpot, isGlobeZooming, zoomGlobeTo } from "../world/globe/globe.js";
import { getZoom, isZoomAtMost } from "../world/globe/globe-zoom.js";
import { pickCity } from "./city-search.js";
import { isDraggingGlobe, wasLastPressADrag } from "./globe-drag.js";
import { countCovered, getNameBox, isNameLeft, isOverlap } from "./globe-names.js";

const cityGroup = document.getElementById("globe-cities");
const title = document.getElementById("title-text");
const placeButton = document.getElementById("place");
// A city fades out near the edge of the ball, where the ground turns away from the viewer (see toViewer in globe-math.js).
const EDGE = { gone: 0.1, full: 0.3 };
// So close to the pointer, in CSS pixels, a city counts as meant: half of --target in globe.css.
const REACH = 22;
// As near as the globe goes, the city that a further zoom opens (see globe-descent.js) is meant from farther away.
const DESCENT_REACH = 70;
// The shown place is this city when they are at most this many degrees apart.
const SAME_PLACE_DEGREES = 0.1;

// The place of the mouse on the page, or null: a finger does not hover.
let mouse = null;
// The place of the last press on the page. The browser of a phone moves the click to a button near the finger, up to 10 pixels
// away, and then the place of the click says nothing about which city is meant.
let pressPoint = null;

document.addEventListener("pointermove", (event) => {
  mouse = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
});
document.documentElement.addEventListener("pointerleave", () => {
  mouse = null;
});
document.addEventListener(
  "pointerdown",
  (event) => (pressPoint = { x: event.clientX, y: event.clientY }),
  { capture: true },
);

// The point of the page that a click is for.
export function getPressPoint(click) {
  return pressPoint ?? { x: click.clientX, y: click.clientY };
}

function getDistance(spot, point) {
  return Math.hypot(spot.x - point.x, spot.y - point.y);
}

// The city whose point is the nearest to a point of the page, or null when none is in reach. The buttons of near cities
// overlap, like London and Paris on a phone, and the browser gives the click to the one on top.
function findCityAt(point, reach = REACH) {
  const near = marks
    .filter(({ button, spot }) => !button.hidden && getDistance(spot, point) <= reach)
    .sort((a, b) => getDistance(a.spot, point) - getDistance(b.spot, point));
  return near[0] ?? null;
}

// The nearest mark in reach of a point of the page, { distance, open }, or null: the point of a city, or the ring that the globe
// draws around the shown place.
export function findMarkAt(point) {
  const found = [];
  const near = findCityAt(point);
  if (near !== null) {
    found.push({ distance: getDistance(near.spot, point), open: () => flyToCity(near.city) });
  }
  const ring = getGlobeSpot(place.latitude, place.longitude);
  const isOnCity = marks.some(({ button, city }) => !button.hidden && isShownPlace(city));
  if (!isOnCity && ring.toViewer >= EDGE.gone && getDistance(ring, point) <= REACH) {
    // The place shows already, so nothing is picked.
    const open = () => zoomGlobeTo(place.latitude, place.longitude);
    found.push({ distance: getDistance(ring, point), open });
  }
  return found.sort((a, b) => a.distance - b.distance)[0] ?? null;
}

function isOnName({ button }, { x, y }) {
  const box = button.querySelector(".globe-city-name").getBoundingClientRect();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

// A click from the keyboard has no pointer press, so its detail is 0: the last drag does not count,
// and neither does the place of the pointer. A press means the nearest point, and one on a name, far from every point, its city. Any
// other press is for globe-press.js: a phone moved it here.
function openCity(event, clickedMark) {
  const isPointerClick = event.detail > 0;
  if ((isPointerClick && wasLastPressADrag()) || isGlobeZooming()) {
    return;
  }
  if (!isPointerClick) {
    flyToCity(clickedMark.city);
    // The cities go with the globe, and the focus would be lost. The place name stays, and says where the flight goes.
    placeButton.focus();
    return;
  }
  const point = getPressPoint(event);
  const nearest = findMarkAt(point);
  if (nearest !== null) {
    nearest.open();
  } else if (clickedMark.button.hidden || isOnName(clickedMark, point)) {
    flyToCity(clickedMark.city);
  }
}

function flyToCity(city) {
  zoomGlobeTo(city.latitude, city.longitude, () => pickCity(city));
}

// A further zoom at this point of the page (see globe-zoom-input.js). False when no city is near.
export function openCityNear(point) {
  const mark = findCityAt(point, DESCENT_REACH);
  if (mark === null) {
    return false;
  }
  flyToCity(mark.city);
  return true;
}

// A mark: { city, button, spot, isLeft }. spot: where the city shows now. isLeft: its name is on the left.
function makeMark(city) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "globe-city";
  const name = document.createElement("span");
  name.className = "globe-city-name";
  name.setAttribute("aria-hidden", "true");
  name.textContent = city.name;
  const text = document.createElement("span");
  text.className = "visually-hidden";
  text.textContent = `${city.name}, ${city.country}`;
  button.append(name, text);
  const mark = { city, button, spot: null, isLeft: false };
  button.addEventListener("click", (event) => openCity(event, mark));
  cityGroup.append(button);
  return mark;
}

const marks = START_CITIES.map(makeMark);

function isShownPlace({ latitude, longitude }) {
  return (
    Math.abs(latitude - place.latitude) < SAME_PLACE_DEGREES &&
    Math.abs(longitude - place.longitude) < SAME_PLACE_DEGREES
  );
}

// Writes a value to the page only when it is new, so a still globe costs nothing.
function setValue(button, name, value) {
  if (button.style.getPropertyValue(name) !== value) {
    button.style.setProperty(name, value);
  }
}

// Which names show: a name hides when it would cover one before it, or the point of another city. The one that is meant comes
// first, then the biggest city. titleBox: the box of the time and the place, which no name covers, or null when the globe does not
// reach it.
function showNames(pointed, titleBox) {
  const shown = marks
    .filter(({ button }) => !button.hidden)
    .sort((a, b) => (b === pointed) - (a === pointed) || b.city.population - a.city.population);
  const boxes = titleBox === null ? [] : [titleBox];
  const points = shown.map(({ spot }) => spot);
  for (const mark of shown) {
    const { button, spot, city, isLeft } = mark;
    const box = getNameBox(spot, city.name, isLeft);
    const isCovering =
      mark !== pointed &&
      (boxes.some((other) => isOverlap(box, other)) || countCovered(box, points, spot) > 0);
    button.classList.toggle("name-covered", isCovering);
    if (!isCovering) {
      boxes.push(box);
    }
  }
}

// From near, a part of the globe is outside the window, and no keyboard should get there.
function isInWindow({ x, y }) {
  return x >= 0 && x <= window.innerWidth && y >= 0 && y <= window.innerHeight;
}

// The city that a click or a further zoom of the mouse means, or null.
const findCityUnderMouse = () => findCityAt(mouse, isZoomAtMost() ? DESCENT_REACH : REACH);

// Puts each button on its city, and shows the names. While the globe zooms, all of them hide. Runs after each drawing of the
// globe (see frame-loop.js).
export function placeCityButtons() {
  const isZooming = isGlobeZooming();
  // Read before the buttons move, so the browser works out the page only once.
  const titleBox = getZoom() > 1 ? title.getBoundingClientRect() : null;
  for (const mark of marks) {
    const { city, button } = mark;
    mark.spot = getGlobeSpot(city.latitude, city.longitude);
    button.hidden = isZooming || mark.spot.toViewer < EDGE.gone || !isInWindow(mark.spot);
  }
  const shown = marks.filter(({ button }) => !button.hidden);
  const points = shown.map(({ spot }) => spot);
  const ball = getGlobeBall();
  for (const mark of shown) {
    const { city, button, spot } = mark;
    mark.isLeft = isNameLeft({ spot, name: city.name, isLeft: mark.isLeft }, points, ball);
    button.classList.toggle("name-left", mark.isLeft);
    button.classList.toggle("shown-place", isShownPlace(city));
    const seen = Math.min(1, (spot.toViewer - EDGE.gone) / (EDGE.full - EDGE.gone));
    // Rounded, so a still globe does not set the place again in each frame.
    setValue(button, "--x", `${Math.round(spot.x)}px`);
    setValue(button, "--y", `${Math.round(spot.y)}px`);
    setValue(button, "--seen", seen.toFixed(2));
  }
  const focused = shown.find(({ button }) => button.matches(":focus-visible"));
  const pointed = mouse === null || isDraggingGlobe() ? focused : (findCityUnderMouse() ?? focused);
  marks.forEach((mark) => mark.button.classList.toggle("pointed", mark === pointed));
  showNames(pointed, titleBox);
}
