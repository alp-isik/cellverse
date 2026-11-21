// Loads before the clock's own scripts, in the test copy of index.html (see take-screenshots.js).
// It freezes everything that changes from run to run, so the same code always draws the same pixels.

// Random numbers from a fixed start (the "mulberry32" formula), the same in every run.
let screenshotSeed = 12345;
Math.random = function () {
  screenshotSeed = (screenshotSeed + 0x6d2b79f5) | 0;
  let t = Math.imul(screenshotSeed ^ (screenshotSeed >>> 15), 1 | screenshotSeed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// The clock stands still. ?hour= in the address sets the time of day.
const frozenNow = Date.now();
Date.now = () => frozenNow;
// ?seconds= sets the animation clock, for example to catch the boat on its trip. It starts at 5.
let frozenSeconds = 5;
const freezeParams = new URLSearchParams(window.location.search);
if (freezeParams.has("seconds")) {
  frozenSeconds = Number(freezeParams.get("seconds"));
}
performance.now = () => frozenSeconds * 1000;

// Nothing saved from an earlier screenshot, like a model moved by ?drag=. All runs share one Chrome profile.
localStorage.clear();

// No network, so the weather stays clear unless ?weather= picks one.
window.fetch = () => Promise.reject(new Error("No network in screenshots."));

// No location, so the sun always follows Oslo.
Object.defineProperty(navigator, "geolocation", { value: undefined });

// A script error shows in the page title, so take-screenshots.js can report it.
window.addEventListener("error", (event) => {
  document.title = "ERROR: " + event.message + " at " + event.filename + ":" + event.lineno;
});
