// The panel under the clock, for every visitor, with 4 tabs: World, with the season, the time and the
// weather (see world-tab.js and sky-row.js), View, with the view and the tour (see view-tab.js), Mode,
// which picks the display mode (see mode-tab.js), and i, with who made it and the data sources. This
// file shows and hides the panel, opens the tabs, and handles the keys.
// Hide hides it, and the browser remembers that, so the clock stays clean after a reload. Keys turns
// the single-key shortcuts off and on (WCAG 2.1.4), and the browser remembers that too. The Edit
// button shows only with ?edit in the address. ?panel=off leaves the panel out, for the screenshot,
// GIF and speed tools. After a few seconds with no input, the panel rests out of sight (see panel-rest.js).

import { getTestValue } from "../../core/test-values.js";
import { getCurrentHour, getPageTime } from "../../core/time.js";
import { isGlobeShown, showGlobeClass, turnViewBy } from "../../background/globe/globe.js";
import { isEditMode, setEditMode } from "../edit.js";
import { startLookTab, stepLookCellSize, stepLookMode } from "./mode-tab.js";
import { restPanelWhenIdle, startPanelRest } from "./panel-rest.js";
import { readSavedFlag, saveFlag } from "../../core/storage.js";
import {
  dropSeasonThePlaceLacks,
  goToNow,
  jumpToHour,
  setSeason,
  showActiveButtons,
  showWorldTab,
  startWorldTab,
  togglePause,
} from "./world-tab.js";
import { dropWeatherThePlaceLacks, stepWeather } from "./sky-row.js";
import { showViewButtons, startViewTab, stepTour, toggleGlobe, toggleTour } from "./view-tab.js";

const demoPanel = document.getElementById("panel");
// The place name and the city search under it (see city-search.js).
const placeArea = document.getElementById("place-area");
const showButton = document.getElementById("panel-show");
const hideButton = document.getElementById("panel-hide");
const keysButton = document.getElementById("panel-keys");
const editButton = document.getElementById("panel-edit");
// The 4 tabs of the panel and their rows, in the order they stand.
const PANEL_TABS = ["world", "view", "mode", "info"];
// The tab the arrow keys work in.
let openTab = "world";

// The number keys 1 to 4 pick a season. Key 0 is the Now button.
const SEASON_KEYS = { 1: "spring", 2: "summer", 3: "autumn", 4: "winter" };
// Shift and an arrow turn the globe by this much: 15 degrees of longitude is one hour of the sun.
const GLOBE_KEY_STEP_DEGREES = 15;
// The key for "the panel is hidden" in the browser's storage (localStorage).
const PANEL_HIDDEN_KEY = "pixel-window-panel-hidden";
// The key for "the single-key shortcuts are off".
const KEYS_OFF_KEY = "pixel-window-keys-off";
let areKeysOn = true;
// The edit mode is for the author: the Edit button and the E key work only when the page opened
// with ?edit. Edit mode itself can be turned off and on again after that.
const isEditAllowed = getTestValue("edit") !== null;

function isPanelOff() {
  if (getTestValue("panel") === "off") {
    return true;
  }
  return false;
}

// A phone or a small window: the open panel would cover most of the clock, so the page starts with
// only the Panel button. The same sizes as the small screen rules in styles.css.
function isSmallScreen() {
  return window.matchMedia("(max-width: 40rem), (max-height: 30rem)").matches;
}

// The Edit button and key E: turns the edit mode on or off (see edit.js).
function toggleEditMode() {
  setEditMode(!isEditMode());
  // The edit mode shows the scene, so the clock leaves the card of the Globe view.
  showGlobeClass();
  showEditButton();
  showActiveButtons();
}

function showEditButton() {
  editButton.setAttribute("aria-pressed", String(isEditMode()));
}

function setPanelVisible(isVisible) {
  const hadFocus =
    demoPanel.contains(document.activeElement) || document.activeElement === showButton;
  demoPanel.hidden = !isVisible;
  showButton.hidden = isVisible;
  // The focus moves to the button that takes its place, else a keyboard visitor starts at the top.
  if (hadFocus) {
    (isVisible ? hideButton : showButton).focus();
  }
  saveFlag(PANEL_HIDDEN_KEY, !isVisible);
}

// The Keys button: turns the single-key shortcuts off and on. Without them, the key hints go away too
// (see .keys-off in styles.css).
function setKeysOn(isOn) {
  areKeysOn = isOn;
  keysButton.setAttribute("aria-pressed", String(isOn));
  document.body.classList.toggle("keys-off", !isOn);
  saveFlag(KEYS_OFF_KEY, !isOn);
}

function handleKey(event) {
  if (!areKeysOn) {
    return;
  }
  // Typing in a text box or a list is not a key for the demo. Neither is a key on the place name or the city search
  // (see city-search.js), where Space and Enter open the search, a key that another part of the
  // page already used, nor a browser shortcut like Ctrl+0 or Alt+Left.
  if (
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLSelectElement ||
    placeArea.contains(event.target) ||
    event.defaultPrevented ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  ) {
    return;
  }
  // Space on a button presses the button.
  if (event.key === " " && event.target instanceof HTMLButtonElement) {
    return;
  }
  if (event.key.startsWith("Arrow")) {
    handleArrowKey(event);
  } else if (event.key === " ") {
    // Stops the page from scrolling down.
    event.preventDefault();
    togglePause();
  } else if (event.key === "h" || event.key === "H") {
    setPanelVisible(demoPanel.hidden);
  } else if (event.key === "t" || event.key === "T") {
    toggleTour();
  } else if (event.key === "g" || event.key === "G") {
    toggleGlobe();
  } else if ((event.key === "e" || event.key === "E") && isEditAllowed) {
    toggleEditMode();
  } else if (event.key === "0") {
    goToNow();
  } else if (Object.hasOwn(SEASON_KEYS, event.key)) {
    setSeason(SEASON_KEYS[event.key]);
  } else if (event.key === "w" || event.key === "W") {
    openPanelTab("world");
  } else if (event.key === "v" || event.key === "V") {
    openPanelTab("view");
  } else if (event.key === "m" || event.key === "M") {
    openPanelTab("mode");
  } else if (event.key === "i" || event.key === "I") {
    openPanelTab("info");
  }
}

// The arrow keys work in the open tab, also while the panel is hidden. In each tab, Up and Down step
// through one row and Left and Right through another. World: Left and Right move 1 hour, Up and Down
// step through the Sky row. View: Up and Down switch the view, Left and Right step through the Tour
// row. Mode: Up and Down pick the mode, Left and Right the cell size. The i tab has none. In the Globe
// view, Shift and an arrow turn the globe, in every tab.
function handleArrowKey(event) {
  // Stops the page from scrolling.
  event.preventDefault();
  if (event.shiftKey && isGlobeShown()) {
    turnGlobeWithKey(event.key);
    return;
  }
  const steps = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 };
  const step = steps[event.key];
  const isUpOrDown = event.key === "ArrowUp" || event.key === "ArrowDown";
  if (openTab === "world") {
    if (isUpOrDown) {
      stepWeather(step);
    } else {
      jumpToHour(getCurrentHour(getPageTime()) + step);
    }
  } else if (openTab === "view") {
    // With 2 views, a step either way is the other view.
    if (isUpOrDown) {
      toggleGlobe();
    } else {
      stepTour(step);
    }
  } else if (openTab === "mode") {
    if (isUpOrDown) {
      stepLookMode(step);
    } else {
      stepLookCellSize(step);
    }
  }
}

// Shift and an arrow: the view moves one step that way, so Shift+Right shows more of the east.
function turnGlobeWithKey(key) {
  const steps = {
    ArrowLeft: [-GLOBE_KEY_STEP_DEGREES, 0],
    ArrowRight: [GLOBE_KEY_STEP_DEGREES, 0],
    ArrowUp: [0, GLOBE_KEY_STEP_DEGREES],
    ArrowDown: [0, -GLOBE_KEY_STEP_DEGREES],
  };
  if (!Object.hasOwn(steps, key)) {
    return;
  }
  turnViewBy(...steps[key]);
}

// W, V, M and I show the panel too, if it was hidden.
function openPanelTab(tabName) {
  showPanelTab(tabName);
  if (demoPanel.hidden) {
    setPanelVisible(true);
  }
}

// Shows the rows of one tab of the panel: "world", "view", "mode" or "info". Only the open tab is in
// the Tab order. The arrow keys go to the other tabs (see handleTabKey).
function showPanelTab(tabName) {
  openTab = tabName;
  for (const name of PANEL_TABS) {
    const tab = document.getElementById("tab-" + name);
    tab.setAttribute("aria-selected", String(name === tabName));
    tab.tabIndex = name === tabName ? 0 : -1;
    document.getElementById(name + "-rows").hidden = name !== tabName;
  }
  // W, V, M or I with the focus in the rows that just hid: the focus goes to the open tab, not lost.
  if (document.activeElement.closest("[hidden]")) {
    document.getElementById("tab-" + tabName).focus();
  }
}

// The keys on a tab, like the WAI-ARIA tabs pattern: Left and Right open the tab before or after it
// (around at the ends), Home the first tab, End the last one. The focus goes with it.
function handleTabKey(event) {
  const index = PANEL_TABS.indexOf(openTab);
  const count = PANEL_TABS.length;
  const newIndexes = {
    ArrowLeft: (index - 1 + count) % count,
    ArrowRight: (index + 1) % count,
    Home: 0,
    End: count - 1,
  };
  if (!Object.hasOwn(newIndexes, event.key)) {
    return;
  }
  // Stops the page from scrolling, and handleKey from moving the hour.
  event.preventDefault();
  const tabName = PANEL_TABS[newIndexes[event.key]];
  showPanelTab(tabName);
  document.getElementById("tab-" + tabName).focus();
}

function startPanel() {
  demoPanel.hidden = readSavedFlag(PANEL_HIDDEN_KEY) || isSmallScreen();
  showButton.hidden = !demoPanel.hidden;
  editButton.hidden = !isEditAllowed;

  startWorldTab();
  startViewTab();
  editButton.addEventListener("click", toggleEditMode);

  for (const name of PANEL_TABS) {
    document.getElementById("tab-" + name).addEventListener("click", () => showPanelTab(name));
  }
  document.querySelector("#panel [role=tablist]").addEventListener("keydown", handleTabKey);
  showPanelTab(openTab);
  setKeysOn(!readSavedFlag(KEYS_OFF_KEY));
  keysButton.addEventListener("click", () => setKeysOn(!areKeysOn));
  startLookTab();
  hideButton.addEventListener("click", () => setPanelVisible(false));
  showButton.addEventListener("click", () => setPanelVisible(true));
  document.addEventListener("keydown", handleKey);
  startPanelRest();

  showEditButton();
  showActiveButtons();
  updatePanel();
  setInterval(updatePanel, 200);
  // Once more right after the first frames, when the camera stands on its scene, so the dots and the
  // status show it at once (see getSceneInView in camera.js).
  requestAnimationFrame(() => requestAnimationFrame(updatePanel));
}

// Runs 5 times per second while the panel is on.
function updatePanel() {
  dropSeasonThePlaceLacks();
  dropWeatherThePlaceLacks();
  showWorldTab();
  showViewButtons();
  restPanelWhenIdle();
}

if (!isPanelOff()) {
  startPanel();
}
