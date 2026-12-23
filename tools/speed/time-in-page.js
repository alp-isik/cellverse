// A module that runs after the clock's own modules (see time-frames.js and ../test-browser.js).
// It draws FRAME_COUNT frames (?minutes= moves the time between them) and puts the average and the
// slowest time in the page title, then the average time until the graphics card has painted the frame too.
// The first frame fills the caches, so it is drawn before the timing starts.

import { drawFrame } from "../../src/world/frame-loop.js";
import { hasGraphicsCard } from "../../src/painted/painted-pictures.js";
import { setTestValue } from "../../src/core/test-values.js";
import { place } from "../../src/place/place.js";
import { getPageTime, setPageTime } from "../../src/core/time.js";
import { waitForPaintedGlobe } from "../../src/world/globe/painted-globe.js";
import { waitForWorldMap } from "../../src/world/globe/world-map.js";

const FRAME_COUNT = 40;

const timingParams = new URLSearchParams(window.location.search);

// ?at=40.71,-74.01 puts the place on the globe, for a view with the painted skyline of its city.
if (timingParams.has("at")) {
  [place.latitude, place.longitude] = timingParams.get("at").split(",").map(Number);
}

// ?minutes= moves the page time that many minutes before each frame, so at dawn and dusk the colors
// change in every frame, like on a fast day.
const minutesPerFrame = Number(timingParams.get("minutes") ?? 0);

// The Globe view draws its land only after its maps are read.
if (timingParams.has("globe")) {
  await (hasGraphicsCard() ? waitForPaintedGlobe() : waitForWorldMap());
}
// The art of a painted view comes a moment after the page. Then a change of the first pictures still runs.
if (!timingParams.has("globe")) {
  while (document.querySelector(".painted-view:not([hidden])") === null) {
    await new Promise(requestAnimationFrame);
  }
  await new Promise((resolve) => setTimeout(resolve, 4000));
}
const changes = [
  ["season", timingParams.get("newSeason")],
  ["weather", timingParams.get("newWeather")],
].filter(([, value]) => value !== null);
drawFrame();
const frameTimes = [];
for (let i = 0; i < FRAME_COUNT; i++) {
  setPageTime(new Date(getPageTime().getTime() + minutesPerFrame * 60 * 1000));
  // ?newSeason= changes the season after some frames, and ?newWeather= the weather. The picture goes there in the seconds
  // after it, so these frames come at a real distance.
  if (i === 5) {
    changes.forEach(([name, value]) => setTestValue(name, value));
  }
  if (changes.length > 0) {
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  const start = performance.now();
  drawFrame();
  frameTimes.push(performance.now() - start);
}
const averageTime = frameTimes.reduce((sum, time) => sum + time, 0) / FRAME_COUNT;
const slowestTime = Math.max(...frameTimes);

// The time of a frame of a painted view or globe until the graphics card has painted it: to read a pixel back waits for it.
let cardTime = 0;
const paintedCanvas = document.querySelector(
  ".globe-view:not([hidden]), .painted-view:not([hidden])",
);
if (paintedCanvas !== null) {
  const gl = paintedCanvas.getContext("webgl2");
  const cardStart = performance.now();
  for (let i = 0; i < FRAME_COUNT; i++) {
    drawFrame();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  cardTime = (performance.now() - cardStart) / FRAME_COUNT;
}
const times = [averageTime, slowestTime, cardTime];
document.title = "SPEED " + times.map((time) => time.toFixed(1)).join(" ");
