// Gets the sky view ready while the search is open: most places that a visitor searches have no painting, and the graphics card of
// a Windows PC needs about 4 seconds to compile that view.

import { prepareWhenIdle } from "../core/idle.js";
import { prepareSky } from "../painted/painted-scenes.js";

const ASK_EVERY_MS = 1000;
const citySearch = document.getElementById("city-search");

setInterval(() => {
  if (!citySearch.hidden) {
    prepareWhenIdle(prepareSky);
  }
}, ASK_EVERY_MS);
