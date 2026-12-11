// A module that runs after the clock's own modules (see take-screenshots.js and ../test-browser.js).
// It imports the same files as the app, so it works on the same camera and canvas.
// ?cam= puts the camera at a position, for example 0.5 for the join between summer and autumn.
// Use it with ?tour=paused, so the camera stays there.
// ?transition= shows the way between the globe and the scene at that many seconds of its timeline,
// zoomed into the place, for example ?transition=1.33 for the scene half faded in over the globe
// (see globe-transition.js). The way out shows the same picture at the same point.
// ?keys= presses keys for the demo panel, for example ?keys=3,ArrowRight.
// ?drag= drags from one grid point to another in edit mode, for example ?drag=160,160,120,150.
// ?click= clicks buttons by id after the drag, for example ?click=edit-duplicate,edit-reset.
// ?add= picks a kind in the Add list of the edit bar before the clicks, for example
// ?add=spring/cherry tree 1&click=edit-add.
// ?skyline shows the skyline of a big city (see skyline.js), without the network, in the general style.
// ?skyline=FR/Paris gives the country code and the name, so it also shows the building style and the
// landmark of that city.
// ?place=TR/Göreme&province=Nevşehir Province&population=2000 shows any place, also a small one, with its
// province (admin1 in the geocoding answer).
// ?globe shows the Globe view, after its world map has loaded.
// ?date= (see freeze.js) is the date the page shows, also with ?season=, which moves the date to a day
// of that season (followTestSeason in ui/panel/world-tab.js). The moon phases and the fireflies need the exact date.
// When its work is done, it sets window.screenshotReady, so take-screenshots.js knows it can take
// the picture.

import { HEIGHT, WIDTH, canvas } from "../../src/background/drawing/canvas.js";
import { camera } from "../../src/background/world/camera.js";
import { drawFrame } from "../../src/background/main.js";
import { showSkylineForCity } from "../../src/background/places/skyline.js";
import { place } from "../../src/place/place.js";
import { getCurrentHour, getDateAtHour, getPageTime, setPageTime } from "../../src/core/time.js";
import { waitForWorldMap } from "../../src/background/globe/world-map.js";
import { holdGlobeTransitionAt } from "../../src/background/globe/globe.js";

const screenshotParams = new URLSearchParams(window.location.search);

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

// The frozen new Date() is the day of ?date=.
if (screenshotParams.has("date")) {
  setPageTime(getDateAtHour(new Date(), getCurrentHour(getPageTime())));
}

// The Globe view reads its world map file first (see world-map.js), then it draws the globe again.
async function drawGlobeWithMap() {
  if (!screenshotParams.has("globe") && !screenshotParams.has("transition")) {
    return;
  }
  await waitForWorldMap();
  drawFrame();
}

if (screenshotParams.has("cam")) {
  camera.position = Number(screenshotParams.get("cam"));
}

// The real seconds are frozen (see freeze.js), so the way stays at this point.
if (screenshotParams.has("transition")) {
  holdGlobeTransitionAt(Number(screenshotParams.get("transition")));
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

// Turns a grid point into a point on the page, the other way around from getGridPoint in edit.js.
function getPagePoint(gridX, gridY) {
  const rect = canvas.getBoundingClientRect();
  const stepSize = Math.max(rect.width / WIDTH, rect.height / HEIGHT);
  const hiddenLeft = (WIDTH * stepSize - rect.width) / 2;
  const hiddenTop = (HEIGHT * stepSize - rect.height) / 2;
  return {
    clientX: rect.left + gridX * stepSize - hiddenLeft,
    clientY: rect.top + gridY * stepSize - hiddenTop,
    bubbles: true,
  };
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

// The camera finds its place in a frame, and the first frame may not have come yet, so drawFrame
// draws one first. The time is frozen, so the frame loop does not draw again on its own.
// The second drawFrame draws the moved model.
if (screenshotParams.has("drag")) {
  const [fromX, fromY, toX, toY] = screenshotParams.get("drag").split(",").map(Number);
  setTimeout(() => {
    drawFrame();
    document.body.dispatchEvent(new PointerEvent("pointerdown", getPagePoint(fromX, fromY)));
    document.body.dispatchEvent(new PointerEvent("pointermove", getPagePoint(toX, toY)));
    document.body.dispatchEvent(new PointerEvent("pointerup", getPagePoint(toX, toY)));
    if (screenshotParams.has("add")) {
      document.getElementById("edit-add-kind").value = screenshotParams.get("add");
    }
    clickButtons();
    drawFrame();
    window.screenshotReady = true;
  }, 500);
} else {
  // The first frame may have come before this file moved the camera. The time is frozen, so the frame
  // loop does not draw again on its own. So it draws a frame now, then presses the keys after it, like
  // a person on a page that already runs, and draws one more frame.
  // The clock text changes on its own timer, every 100 ms (see clock.js), so after key presses the
  // test waits a bit longer, until the clock shows the new time.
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
      window.screenshotReady = true;
    }, waitMs);
  });
}
