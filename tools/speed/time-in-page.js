// Loads after the clock's own scripts, in the test copy of index.html (see time-frames.js).
// It draws FRAME_COUNT frames and puts the average and the slowest time in the page title.
// The first frame fills the caches, so it is drawn before the timing starts.

const FRAME_COUNT = 40;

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
