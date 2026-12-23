// The hint of the first visit, over the globe: what a press there does. It goes with the first press, key or turn of the wheel, and
// never comes back. The rotate hint waits until it is gone (see small-screens.css).

import { isTouchDevice } from "../core/device.js";
import { readSavedFlag, saveFlag } from "../core/storage.js";
import { isGlobeChosen } from "../world/globe/globe.js";

const SEEN_KEY = "cellverse-first-hint-seen";
const FIRST_ACTIONS = ["pointerdown", "keydown", "wheel"];

const hint = document.getElementById("first-hint");

function closeHint() {
  FIRST_ACTIONS.forEach((name) => document.removeEventListener(name, closeHint, true));
  hint.hidden = true;
  saveFlag(SEEN_KEY, true);
}

// Only a first visit opens on the globe with nothing in the address.
if (isGlobeChosen() && window.location.search === "" && !readSavedFlag(SEEN_KEY)) {
  const press = isTouchDevice() ? "Tap" : "Click";
  hint.textContent = `${press} a city, or the place name to search one`;
  hint.hidden = false;
  FIRST_ACTIONS.forEach((name) => document.addEventListener(name, closeHint, true));
}
