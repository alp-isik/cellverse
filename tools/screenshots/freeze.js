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

const freezeParams = new URLSearchParams(window.location.search);

// The clock and the date stand still. The date is 2026-11-21, or ?date= in the address, like
// ?date=2026-11-24. The moon phase follows the date (see moon.js). ?hour= sets the time of day.
let frozenDateText = "2026-11-21";
if (freezeParams.has("date")) {
  frozenDateText = freezeParams.get("date");
}
const frozenNow = new Date(frozenDateText + "T12:00:00").getTime();
// A Date made with nothing in it, like new Date(), gets the frozen time too.
const RealDate = Date;
window.Date = class extends RealDate {
  constructor(...args) {
    if (args.length === 0) {
      super(frozenNow);
    } else {
      super(...args);
    }
  }

  static now() {
    return frozenNow;
  }
};

// ?seconds= sets the animation clock, for example to catch the boat on its trip. It starts at 5.
let frozenSeconds = 5;
if (freezeParams.has("seconds")) {
  frozenSeconds = Number(freezeParams.get("seconds"));
}
performance.now = () => frozenSeconds * 1000;

// Nothing saved from an earlier screenshot, like a picked display mode. All runs share one Chrome profile.
localStorage.clear();

// No network, so the weather stays clear unless ?weather= picks one. Only files of the page itself load, the same in
// every run: the world map of the Globe view (see world-map.js), and with ?painted=on the art of the painted views, and
// the land and the climate of the place. The drawn cases do without the last two: they get them from ?land= and
// ?climate=.
const isPaintedCase = freezeParams.get("painted") === "on";
const PAINTED_FILES = /^(land|climate|waves)\/|\/src\/painted\//;
const realFetch = window.fetch;
window.fetch = (address, options) => {
  const file = String(address);
  if (file.startsWith("globe/") || (isPaintedCase && PAINTED_FILES.test(file))) {
    return realFetch(address, options);
  }
  return Promise.reject(new Error("No network in screenshots."));
};

// No location, so the sun always follows Oslo.
Object.defineProperty(navigator, "geolocation", { value: undefined });

// A script error shows in the page title, so take-screenshots.js can report it.
window.addEventListener("error", (event) => {
  document.title = "ERROR: " + event.message + " at " + event.filename + ":" + event.lineno;
});
