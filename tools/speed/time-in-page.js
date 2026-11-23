// A module that runs after the clock's own modules (see time-frames.js and ../test-browser.js).
// It draws FRAME_COUNT frames and puts the average and the slowest time in the page title.
// The first frame fills the caches, so it is drawn before the timing starts.

import { camera } from "../../src/background/world/camera.js";
import { drawFrame } from "../../src/background/main.js";

const FRAME_COUNT = 40;

// ?cam= puts the camera at a position, for example 0.5 for the join between summer and autumn.
// Use it with ?tour=paused, so the camera stays there.
const timingParams = new URLSearchParams(window.location.search);
if (timingParams.has("cam")) {
  camera.position = Number(timingParams.get("cam"));
}

drawFrame();
const frameTimes = [];
for (let i = 0; i < FRAME_COUNT; i++) {
  const start = performance.now();
  drawFrame();
  frameTimes.push(performance.now() - start);
}
const averageTime = frameTimes.reduce((sum, time) => sum + time, 0) / FRAME_COUNT;
const slowestTime = Math.max(...frameTimes);
document.title = `SPEED ${averageTime.toFixed(1)} ${slowestTime.toFixed(1)}`;
