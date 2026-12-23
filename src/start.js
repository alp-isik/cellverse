// Runs in the page itself, before the app is there (see vite.config.mjs): it asks for what the first picture always needs, while
// the code of the app is still on its way. The app asks for the same addresses later, and the browser gives it these answers.

import { getBlockName } from "./place/block-files.js";
import { readSavedPlace } from "./place/saved-place.js";
import { getWeatherAddress } from "./world/weather/weather-address.js";

// The code that draws a painting. vite.config.mjs knows the names of the built files.
/* global ENGINE_FILES */

// The browser reads such a file only once if it is asked for in the same way as later in the app.
function askEarly(address) {
  const link = document.createElement("link");
  Object.assign(link, { rel: "preload", as: "fetch", href: address, crossOrigin: "anonymous" });
  document.head.append(link);
}

// After the code of the app, which needs the line first.
function askForEngine() {
  for (const file of ENGINE_FILES) {
    const link = document.createElement("link");
    Object.assign(link, {
      rel: "modulepreload",
      href: file,
      crossOrigin: "anonymous",
      fetchPriority: "low",
    });
    document.head.append(link);
  }
}

function askForPainting(place) {
  const block = getBlockName(place.latitude, place.longitude);
  for (const folder of ["land", "climate", "waves"]) {
    askEarly(`${folder}/${block}.png`);
  }
  askEarly(getWeatherAddress(place));
  askForEngine();
}

// The same choice as in world/globe/globe.js: a first visit opens on the globe. A page with test values can show anything, so it
// waits for the app.
if (window.location.search === "") {
  const place = readSavedPlace();
  if (place === null) {
    ["earth", "relief", "seasons"].forEach((map) => askEarly(`globe/first/${map}.webp`));
  } else {
    askForPainting(place);
  }
}
