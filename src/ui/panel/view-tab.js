// The View tab of the panel (see panel.js): the view (the scene, or the Globe view, see globe.js), the
// tour of the camera (see camera.js) and a test weather in the Sky row (see weather.js). The keys are
// in panel.js: V opens the tab, then Left and Right step through the weather of the Sky row.

import { getTestValue, setTestValue } from "../../core/test-values.js";
import { getTourSpeed, isTourMode } from "../../background/world/camera.js";
import { getTestWeatherKind, isWeatherPossible } from "../../background/weather/weather.js";
import { isGlobeChosen, isGlobeShown, setGlobeShown } from "../../background/globe/globe.js";

const tourButtons = document.querySelectorAll("[data-tour]");
const weatherButtons = document.querySelectorAll("[data-weather]");
const viewButtons = document.querySelectorAll("[data-view]");

// The Sky row: "" is the real weather, the others are for testing (see weather.js). A weather that
// never happens at the place has no button.
function setTestWeather(kind) {
  if (kind !== "" && !isWeatherPossible(kind)) {
    return;
  }
  if (kind === "") {
    setTestValue("weather", null);
  } else {
    setTestValue("weather", kind);
  }
  showViewButtons();
}

// The weather in the Sky row now: "" for the real weather.
function getActiveWeather() {
  const kind = getTestWeatherKind();
  if (kind === null) {
    return "";
  }
  return kind;
}

// Left and Right in the View tab: the weather before or after the picked one in the Sky row, around
// at the ends. Only the weather that can happen at the place counts.
export function stepWeather(step) {
  const kinds = [...weatherButtons]
    .filter((button) => !button.hidden)
    .map((button) => button.dataset.weather);
  const index = kinds.indexOf(getActiveWeather());
  setTestWeather(kinds[(index + step + kinds.length) % kinds.length]);
}

// In tour mode (?tour=slow or ?tour=fast in the address), the camera glides around the whole world
// (see camera.js). tourSpeed "paused" stops it where it is, and "" ends the tour.
// The tour does not change the day speed.
function setTour(tourSpeed) {
  if (tourSpeed === "") {
    setTestValue("tour", null);
  } else {
    setTestValue("tour", tourSpeed);
  }
  showViewButtons();
}

// The View row and key G: the scene, or the Globe view (see globe.js).
function setView(view) {
  setGlobeShown(view === "globe");
  showViewButtons();
}

// It flips the visitor's pick, not the view on the screen: the edit mode always shows the scene.
export function toggleGlobe() {
  setView(isGlobeChosen() ? "scene" : "globe");
}

// Key T: starts a slow tour, or ends the tour.
export function toggleTour() {
  if (isTourMode()) {
    setTour("");
  } else {
    setTour("slow");
  }
}

// Lights the picked button of each row.
export function showViewButtons() {
  let activeTour = getTourSpeed();
  if (activeTour === null) {
    activeTour = "";
  }
  tourButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.tour === activeTour));
  });
  const activeWeather = getActiveWeather();
  weatherButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.weather === activeWeather));
  });
  const activeView = isGlobeShown() ? "globe" : "scene";
  viewButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.view === activeView));
  });
}

// A picked weather that the place does not have, like snow after a search for Singapore, goes back to
// the real one. Runs 5 times per second (see panel.js).
export function dropWeatherThePlaceLacks() {
  const testWeather = getTestValue("weather");
  if (testWeather !== null && !isWeatherPossible(testWeather)) {
    setTestValue("weather", null);
  }
}

// Only the weather that can happen at the place has a button. The view can change outside the panel,
// like after a click on a city of the globe, so the buttons are lit here too. Runs 5 times per second
// (see panel.js).
export function showViewTab() {
  weatherButtons.forEach((button) => {
    button.hidden = button.dataset.weather !== "" && !isWeatherPossible(button.dataset.weather);
  });
  showViewButtons();
}

// Makes the buttons of the View tab work.
export function startViewTab() {
  tourButtons.forEach((button) => {
    button.addEventListener("click", () => setTour(button.dataset.tour));
  });
  viewButtons.forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });
  weatherButtons.forEach((button) => {
    button.addEventListener("click", () => setTestWeather(button.dataset.weather));
  });
}
