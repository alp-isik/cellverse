// The text of the scene for screen readers: the canvas #background is a picture (role="img"), and its
// aria-label says what it shows, like "A pixel-art scene of Oslo, Norway: winter, day". It follows the
// place, the season the camera shows and the time of day. In the Globe view it says that it shows the
// Earth.

import { getCurrentHour, getPageTime } from "../core/time.js";
import { getPlaceSunTimes, getTimeOfDay } from "../background/sky/sun.js";
import { place } from "../place/place.js";
import { getSeasonInView } from "../background/world/camera.js";
import { isGlobeShown } from "../background/globe/globe.js";

const sceneCanvas = document.getElementById("background");

function updateSceneLabel() {
  const now = getPageTime();
  const sunTimes = getPlaceSunTimes(now);
  const timeOfDay = getTimeOfDay(getCurrentHour(now), sunTimes);
  let label;
  if (isGlobeShown()) {
    label = `The Earth from space, with a dot on ${place.name}, where it is ${timeOfDay}`;
  } else {
    label = `A pixel-art scene of ${place.name}: ${getSeasonInView(now)}, ${timeOfDay}`;
  }
  // The label is set again only when it changes.
  if (sceneCanvas.getAttribute("aria-label") !== label) {
    sceneCanvas.setAttribute("aria-label", label);
  }
}

updateSceneLabel();
setInterval(updateSceneLabel, 1000);
