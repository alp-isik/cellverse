// The Back of the browser and of a phone: it closes the open menu or search, then goes from the scene to the globe, and the next
// one leaves the page. Forward goes the same way in again.
// The page is a pile of layers: the globe at the bottom, on it the scene, and on that the menu or the search. Each layer over the
// globe has one entry in the history, which says in its state which layers are there. So another scene, or a menu that opens a
// second time, never adds more.

import { isGlobeChosen } from "../world/globe/globe.js";
import { closeSearch, openSearch } from "./city-search.js";
import { closeMenu, openMenu, toggleView } from "./menu/menu.js";
import { isPageZoomed } from "./page-zoom.js";

const CHECK_MS = 200;
// A step back that the browser never makes.
const LONGEST_STEP_MS = 1000;

const menu = document.getElementById("menu");
const citySearch = document.getElementById("city-search");
// When the page itself asked for a step back, or null. The browser makes it a bit later.
let askedAtMs = null;
// The layers that the history gets at the next check, or null.
let dueLayers = null;
let lastSearch = window.location.search;

function getPageLayers() {
  const layers = isGlobeChosen() ? [] : ["scene"];
  if (!menu.hidden) {
    layers.push("menu");
  } else if (!citySearch.hidden) {
    layers.push("search");
  }
  return layers;
}

function getHistoryLayers() {
  return history.state?.layers ?? [];
}

const isSame = (first, second) => first.join() === second.join();

// Chrome skips an entry that comes before the visitor did anything, so the page waits for the first press.
function canAddEntries() {
  return navigator.userActivation?.hasBeenActive ?? true;
}

// Makes the history follow the page.
function followPage() {
  lastSearch = window.location.search;
  const isStepComing = askedAtMs !== null && performance.now() - askedAtMs < LONGEST_STEP_MS;
  // With a step, Chrome also brings back the zoom of 2 fingers that the page had at that entry, so a zoomed page takes none.
  if (isStepComing || isPageZoomed()) {
    return;
  }
  askedAtMs = null;
  const layers = getPageLayers();
  const known = getHistoryLayers();
  if (isSame(layers, known) || (layers.length > known.length && !canAddEntries())) {
    dueLayers = null;
    return;
  }
  // One check later, so one press never adds an entry and takes it away again.
  if (dueLayers === null || !isSame(layers, dueLayers)) {
    dueLayers = layers;
    return;
  }
  dueLayers = null;
  if (layers.length < known.length) {
    askedAtMs = performance.now();
    history.go(layers.length - known.length);
    return;
  }
  const covered = layers.slice(0, known.length);
  if (!isSame(covered, known)) {
    history.replaceState({ layers: covered }, "");
  }
  for (let count = known.length + 1; count <= layers.length; count++) {
    history.pushState({ layers: layers.slice(0, count) }, "");
  }
}

// Makes the page follow the history, after a press on Back or Forward.
function followHistory() {
  // Each entry has the address of its time. The one of now stays, or an old ?city= would come back.
  history.replaceState(history.state, "", lastSearch === "" ? "?" : lastSearch);
  const wasAsked = askedAtMs !== null;
  askedAtMs = null;
  if (wasAsked) {
    return;
  }
  const layers = getHistoryLayers();
  if (!layers.includes("menu") && !menu.hidden) {
    closeMenu();
  }
  if (!layers.includes("search") && !citySearch.hidden) {
    closeSearch();
  }
  if (layers.includes("scene") === isGlobeChosen()) {
    toggleView();
  }
  if (layers.includes("menu") && menu.hidden) {
    openMenu();
  }
  if (layers.includes("search") && citySearch.hidden) {
    openSearch();
  }
}

window.addEventListener("popstate", followHistory);
setInterval(followPage, CHECK_MS);
