// A module that runs after the clock's own modules (see take-screenshots.js and ../test-browser.js).
// It imports the same files as the app, so it works on the same camera and canvas. ?cam= puts the
// camera at a position, for example 0.5 for the join between summer and autumn. Use it with
// ?tour=paused, so the camera stays there. ?transition= shows the way between the globe and the scene
// at that many seconds of its timeline, zoomed into the place, for example ?transition=1.33 for the
// scene half faded in over the globe (see globe-transition.js). The way out shows the same picture at
// the same point. ?keys= presses keys for the menu, for example ?keys=3,ArrowRight. ?click=
// clicks buttons by id after the keys, for example ?click=about-button. ?skyline shows the skyline of
// a big city (see skyline.js), without the network, in the general style. ?skyline=FR/Paris gives the
// country code and the name, so it also shows the building style and the landmark of that city.
// ?place=TR/Göreme&province=Nevşehir Province&population=2000 shows any place, also a small one, with
// its province (admin1 in the geocoding answer). ?globe shows the Globe view, after its world map has
// loaded. ?painted=on shows the painted
// views, once their art has loaded. ?date= (see freeze.js) is the date the page shows, also with ?season=, which moves the date
// to a day of that season (followTestSeason in ui/menu/world-tab.js). The moon phases and the
// fireflies need the exact date. When its work is done, it sets window.screenshotReady, so
// take-screenshots.js knows it can take the picture.

import { camera } from "../../src/world/camera.js";
import { drawFrame } from "../../src/world/frame-loop.js";
import { showSkylineForCity } from "../../src/world/city/skyline.js";
import { isClimateFileRead } from "../../src/place/climate.js";
import { place } from "../../src/place/place.js";
import { findSkyline, getPaintedCity } from "../../src/painted/painted-city.js";
import {
  getCurrentHour,
  getDateAtHour,
  getPageTime,
  jumpToHour,
  setPageTime,
  setShownTimeZone,
} from "../../src/core/time.js";
import { waitForPaintedGlobe } from "../../src/world/globe/painted-globe.js";
import { waitForWorldMap } from "../../src/world/globe/world-map.js";
import { holdGlobeTransitionAt } from "../../src/world/globe/globe.js";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const screenshotParams = new URLSearchParams(window.location.search);

// The usual place of the pictures. The page itself starts in London (see place/start-city.js), which has paintings of its own.
const OSLO = {
  name: "Oslo",
  country: "Norway",
  country_code: "NO",
  admin1: "Oslo",
  latitude: 59.91,
  longitude: 10.75,
  population: 1082575,
};
Object.assign(place, {
  latitude: OSLO.latitude,
  longitude: OSLO.longitude,
  name: "Oslo, Norway",
  city: OSLO,
});
setShownTimeZone("Europe/Oslo");
if (screenshotParams.has("hour")) {
  jumpToHour(Number(screenshotParams.get("hour")));
}
showSkylineForCity(OSLO);

// A population that makes any place a big city.
const BIG_TEST_POPULATION = 1000000;

if (screenshotParams.has("skyline")) {
  let countryCode = "";
  let name = screenshotParams.get("skyline");
  if (name.includes("/")) {
    [countryCode, name] = name.split("/");
  }
  // The page keeps the city in place.city too, like a real place (see place.js), for the spring trees.
  place.city = { name: name, country_code: countryCode, population: BIG_TEST_POPULATION };
  showSkylineForCity(place.city);
}

if (screenshotParams.has("place")) {
  const [countryCode, name] = screenshotParams.get("place").split("/");
  place.city = {
    name: name,
    country_code: countryCode,
    admin1: screenshotParams.get("province") ?? undefined,
    population: Number(screenshotParams.get("population") ?? 0),
  };
  showSkylineForCity(place.city);
}

// ?at=-3.1,-60&zone=America/Manaus puts the place on the globe: latitude, longitude and time zone. The sun and the animals
// of the rainforest follow it. The hour of ?hour= is the one in this zone.
if (screenshotParams.has("at")) {
  [place.latitude, place.longitude] = screenshotParams.get("at").split(",").map(Number);
  setShownTimeZone(screenshotParams.get("zone"));
  jumpToHour(Number(screenshotParams.get("hour")));
}

// The frozen new Date() is the day of ?date=.
if (screenshotParams.has("date")) {
  setPageTime(getDateAtHour(new Date(), getCurrentHour(getPageTime())));
}

// The Globe view reads its world map file first (see world-map.js), then it draws the globe again.
async function drawGlobeWithMap() {
  if (!screenshotParams.has("globe") && !screenshotParams.has("transition")) {
    return;
  }
  await (screenshotParams.get("painted") === "on" ? waitForPaintedGlobe() : waitForWorldMap());
  drawFrame();
}

if (screenshotParams.has("cam")) {
  camera.position = Number(screenshotParams.get("cam"));
}

// The real seconds are frozen (see freeze.js), so the way stays at this point.
if (screenshotParams.has("transition")) {
  holdGlobeTransitionAt(Number(screenshotParams.get("transition")));
}

// The art of a painted view comes a moment after the page. The time is frozen, so nothing draws in between.
async function waitForPaintedView() {
  // On the globe no view shows (see drawGlobeWithMap).
  if (screenshotParams.get("painted") !== "on" || screenshotParams.has("globe")) {
    return;
  }
  // The first painted picture starts the clock of everybody in it. So it waits for the date of ?season=, which moves when
  // the climate of the place is in, at most 0.2 seconds later (followTestSeason in ui/menu/world-tab.js).
  while (!isClimateFileRead(place.latitude, place.longitude)) {
    await wait(20);
  }
  await wait(300);
  while (document.querySelector(".painted-view:not([hidden])") === null) {
    await wait(50);
    drawFrame();
  }
  await waitForPaintedCity();
}

// Longer than the painted skyline of a city needs to come in, in milliseconds (see painted-city.js).
const CITY_IS_IN = 2000;

// The painted skyline comes a moment after its view. The time is frozen, so it goes on once, until the skyline is all there.
async function waitForPaintedCity() {
  if (findSkyline(place) === undefined) {
    return;
  }
  while (getPaintedCity(place) === null) {
    await wait(20);
  }
  const later = performance.now() + CITY_IS_IN;
  performance.now = () => later;
  drawFrame();
}

// Presses the keys of ?keys=, like a person on a page that already runs.
function pressKeys() {
  if (!screenshotParams.has("keys")) {
    return;
  }
  screenshotParams
    .get("keys")
    .split(",")
    .forEach((key) => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: key }));
    });
}

// Clicks the buttons named in ?click=, by their ids, in order.
function clickButtons() {
  if (screenshotParams.has("click")) {
    screenshotParams
      .get("click")
      .split(",")
      .forEach((id) => document.getElementById(id).click());
  }
}

// The first frame may have come before this file moved the camera. The time is frozen, so the frame
// loop does not draw again on its own. So it draws a frame now, then presses the keys after it, like
// a person on a page that already runs, and draws one more frame.
// The clock text changes on its own timer, every 100 ms (see title.js), so after key presses the
// test waits a bit longer, until the title shows the new time.
requestAnimationFrame(() => {
  drawFrame();
  pressKeys();
  clickButtons();
  drawFrame();
  let waitMs = 0;
  if (screenshotParams.has("keys")) {
    waitMs = 200;
  }
  setTimeout(async () => {
    await drawGlobeWithMap();
    await waitForPaintedView();
    window.screenshotReady = true;
  }, waitMs);
});
