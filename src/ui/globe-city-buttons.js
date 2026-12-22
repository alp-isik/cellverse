// The cities of the Globe view as buttons (see big-cities.js): a small point on each city that faces the viewer. A city with
// paintings of its own (see place/start-city.js) has a bigger point, and always shows its name. The others show it when the
// mouse comes near, or with the focus of the keyboard. A click, a tap, or Enter on a focused city zooms the globe into
// it and opens its scene (zoomGlobeTo), with the city picked the same way as a city from the search
// (pickCity in city-search.js). The buttons are in the Tab order in the order of the list, so a
// keyboard visitor reaches them too. A drag that starts on a city turns the globe, and its click does
// not open the city (see globe-drag.js).

import { START_CITIES } from "../place/start-city.js";
import { place } from "../place/place.js";
import { getCoverScale } from "../world/drawing/canvas.js";
import { BIG_CITIES } from "../world/globe/big-cities.js";
import { getGlobeSpot, isGlobeZooming, zoomGlobeTo } from "../world/globe/globe.js";
import { getGlobeRadius } from "../world/globe/globe-picture.js";
import { pickCity } from "./city-search.js";
import { isDraggingGlobe, wasLastPressADrag } from "./globe-drag.js";
import { countCovered, getNameBox, isNameLeft, isOverlap } from "./globe-names.js";

const cityGroup = document.getElementById("globe-cities");
// A city fades out near the edge of the ball, where the ground turns away from the viewer (see toViewer in globe-math.js).
const EDGE = { gone: 0.1, full: 0.3 };
// So close to the pointer, in CSS pixels, a city counts as meant: half of --target in globe.css.
const REACH = 22;
// The shown place is this city when they are at most this many degrees apart.
const SAME_PLACE_DEGREES = 0.1;

const isPainted = ({ name }) => START_CITIES.some((city) => city.name === name);
const CITIES = [
  ...BIG_CITIES,
  ...START_CITIES.filter(({ name }) => BIG_CITIES.every((city) => city.name !== name)),
];

// The place of the mouse on the page, or null: a finger does not hover.
let mouse = null;

document.addEventListener("pointermove", (event) => {
  mouse = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
});
document.documentElement.addEventListener("pointerleave", () => {
  mouse = null;
});

function getDistance(spot, point) {
  return Math.hypot(spot.x - point.x, spot.y - point.y);
}

// The city whose point is the nearest to a point of the page, or null when none is in reach. The buttons of near cities
// overlap, like London and Paris on a phone, and the browser gives the click to the one on top.
function findCityAt(point) {
  const near = marks
    .filter(({ button, spot }) => !button.hidden && getDistance(spot, point) <= REACH)
    .sort((a, b) => getDistance(a.spot, point) - getDistance(b.spot, point));
  return near[0] ?? null;
}

// A click from the keyboard has no pointer press, so its detail is 0: the last drag does not count,
// and neither does the place of the pointer. A click on a name is far from every point.
function openCity(event, clickedMark) {
  const isPointerClick = event.detail > 0;
  if ((isPointerClick && wasLastPressADrag()) || isGlobeZooming()) {
    return;
  }
  const point = { x: event.clientX, y: event.clientY };
  const { city } = (isPointerClick && findCityAt(point)) || clickedMark;
  zoomGlobeTo(city.latitude, city.longitude, () => pickCity(city));
}

// A mark: { city, button, spot, isLeft }. spot: where the city shows now. isLeft: its name is on the left.
function makeMark(city) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "globe-city";
  button.classList.toggle("painted", isPainted(city));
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

const marks = CITIES.map(makeMark);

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

// Which names show: the ones that always do, and first of all the one that is meant. A name that would cover one before it
// hides, or the point of another city with paintings.
function showNames(pointed) {
  const shown = marks
    .filter((mark) => !mark.button.hidden && (mark === pointed || isPainted(mark.city)))
    .sort((a, b) => (b === pointed) - (a === pointed));
  const boxes = [];
  const points = shown.map(({ spot }) => spot);
  for (const mark of shown) {
    const { button, spot, city, isLeft } = mark;
    const box = getNameBox(spot, city.name, isLeft);
    const isCovering =
      boxes.some((other) => isOverlap(box, other)) ||
      (mark !== pointed && countCovered(box, points, spot) > 0);
    button.classList.toggle("name-covered", isCovering);
    if (!isCovering) {
      boxes.push(box);
    }
  }
}

// Puts each button on its city, and shows the names. While the globe zooms, all of them hide. Runs after each drawing of the
// globe (see frame-loop.js).
export function placeCityButtons() {
  const isZooming = isGlobeZooming();
  for (const mark of marks) {
    const { city, button } = mark;
    mark.spot = getGlobeSpot(city.latitude, city.longitude);
    button.hidden = isZooming || mark.spot.toViewer < EDGE.gone;
  }
  const shown = marks.filter(({ button }) => !button.hidden);
  const points = shown.map(({ spot }) => spot);
  const ball = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    radius: getGlobeRadius() * getCoverScale(),
  };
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
  const pointed = mouse === null || isDraggingGlobe() ? focused : (findCityAt(mouse) ?? focused);
  marks.forEach((mark) => mark.button.classList.toggle("pointed", mark === pointed));
  showNames(pointed);
}
