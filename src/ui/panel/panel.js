// The panel under the clock, for every visitor, with 4 tabs: Globe and Scene, which share the rows of
// the time (see world-tab.js, tour-row.js and sky-row.js), Mode, which picks the display mode (see
// mode-tab.js), and i, with the Keys switch, who made it and the data sources. This file shows and
// hides the panel, opens the tabs, switches the view, and handles the keys.
// The Globe and Scene tabs are also the switch of the view (see globe.js), and the lit one always
// matches the view on the screen: a change of the view from elsewhere, like a click on a city of the
// globe, lights the other one. The globe hides the rows that only change the scene.
// Hide hides the panel, and the browser remembers that, so the clock stays clean after a reload. Keys
// turns the single-key shortcuts off and on (WCAG 2.1.4), and the browser remembers that too. The Edit
// button shows only with ?edit in the address. ?panel=off leaves the panel out, for the screenshot,
// GIF and speed tools. After a few seconds with no input, the panel rests out of sight (see
// panel-rest.js).

import { getTestValue } from "../../core/test-values.js";
import { getCurrentHour, getPageTime } from "../../core/time.js";
import {
  isGlobeChosen,
  setGlobeShown,
  showGlobeClass,
  turnViewBy,
} from "../../background/globe/globe.js";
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
import { endTour, showTourButtons, startTourRow, toggleTour } from "./tour-row.js";

const demoPanel = document.getElementById("panel");
// The place name and the city search under it (see city-search.js).
const placeArea = document.getElementById("place-area");
const showButton = document.getElementById("panel-show");
const hideButton = document.getElementById("panel-hide");
const keysButton = document.getElementById("panel-keys");
const editButton = document.getElementById("panel-edit");
// The 4 tabs of the panel, in the order they stand, and the id of the rows each one shows. Globe and
// Scene share their rows.
const PANEL_TABS = ["globe", "scene", "mode", "info"];
const TAB_ROWS = { globe: "world-rows", scene: "world-rows", mode: "mode-rows", info: "info-rows" };
// The open tab, which the arrow keys work in. startPanel sets it to the view on the screen.
let openTab = "scene";
// The picked view at the last update of the panel: "globe" or "scene".
let lastShownView = "scene";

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

function isViewTab(tabName) {
  if (tabName === "globe" || tabName === "scene") {
    return true;
  }
  return false;
}

// The picked view: "globe" or "scene". It changes at the press, also while the way to it still runs
// (see globe-transition.js), so the lit tab follows the press at once. The edit mode always shows the
// scene.
function getShownView() {
  if (isGlobeChosen() && !isEditMode()) {
    return "globe";
  }
  return "scene";
}

// The Edit button and key E: turns the edit mode on or off (see edit.js).
function toggleEditMode() {
  setEditMode(!isEditMode());
  // The edit mode shows the scene, so the clock leaves the card of the Globe view.
  showGlobeClass();
  showEditButton();
  showActiveButtons();
  followView();
}

function showEditButton() {
  editButton.setAttribute("aria-pressed", String(isEditMode()));
}

// The Globe and Scene tabs and the keys G and S: show the globe or the scene. Opening the globe ends
// the tour, and the edit mode, which always shows the scene. The view changes only through
// setGlobeShown (see globe.js), and only when it is another view, so a click on the open tab does not
// stop a turn of the globe.
function showView(view) {
  const wantsGlobe = view === "globe";
  if (wantsGlobe) {
    endTour();
    if (isEditMode()) {
      toggleEditMode();
    }
  }
  if (isGlobeChosen() !== wantsGlobe) {
    setGlobeShown(wantsGlobe);
  }
  // The panel made this change, so followView must not take it for a change from elsewhere.
  rememberShownView();
}

// Key G: the globe, or the scene when the visitor picked the globe. It flips the visitor's pick, not
// the view on the screen: in the edit mode, G on the scene turns the pick of the globe off.
function toggleView() {
  const view = isGlobeChosen() ? "scene" : "globe";
  showView(view);
  showPanelTab(view);
}

// Notes the picked view. The class globe-picked hides the rows that only change the scene (see
// styles.css).
function rememberShownView() {
  lastShownView = getShownView();
  demoPanel.classList.toggle("globe-picked", lastShownView === "globe");
}

// The view can change outside the panel: a click on a city of the globe, "Use my location", the edit
// mode. Then the other view tab lights. Runs 5 times per second, and after the edit
// mode changes. With Mode or i open, the open tab stays.
function followView() {
  const view = getShownView();
  if (view === lastShownView) {
    return;
  }
  rememberShownView();
  if (isViewTab(openTab)) {
    showPanelTab(view);
  }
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

// The Keys button in the i tab: turns the single-key shortcuts off and on. Without them, the key hints
// go away too (see .keys-off in styles.css).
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
  const key = event.key.toLowerCase();
  if (event.key.startsWith("Arrow")) {
    handleArrowKey(event);
  } else if (event.key === " ") {
    // Stops the page from scrolling down.
    event.preventDefault();
    togglePause();
  } else if (key === "h") {
    setPanelVisible(demoPanel.hidden);
  } else if (key === "g") {
    toggleView();
  } else if (key === "s") {
    showView("scene");
    openPanelTab("scene");
  } else if (key === "m") {
    openPanelTab("mode");
  } else if (key === "i") {
    openPanelTab("info");
  } else if (key === "e" && isEditAllowed) {
    toggleEditMode();
  } else if (event.key === "0") {
    goToNow();
  } else if (lastShownView === "globe") {
    // The seasons and the tour do not show on the globe, so their keys do nothing there.
    return;
  } else if (key === "t") {
    toggleTour();
  } else if (Object.hasOwn(SEASON_KEYS, event.key)) {
    setSeason(SEASON_KEYS[event.key]);
  }
}

// The arrow keys work in the open tab, also while the panel is hidden. Globe and Scene: Left and Right
// move 1 hour, and in the Scene tab, Up and Down step through the Sky row. Mode: Up and Down pick the
// mode, Left and Right the cell size. The i tab has none. In the Globe view, Shift and an arrow turn
// the globe, in every tab.
function handleArrowKey(event) {
  // Stops the page from scrolling.
  event.preventDefault();
  if (event.shiftKey && lastShownView === "globe") {
    turnGlobeWithKey(event.key);
    return;
  }
  const steps = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 };
  const step = steps[event.key];
  const isUpOrDown = event.key === "ArrowUp" || event.key === "ArrowDown";
  if (isViewTab(openTab)) {
    if (!isUpOrDown) {
      jumpToHour(getCurrentHour(getPageTime()) + step);
    } else if (openTab === "scene") {
      stepWeather(step);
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

// S, M and I show the panel too, if it was hidden. G does not: it is the switch of the view.
function openPanelTab(tabName) {
  showPanelTab(tabName);
  if (demoPanel.hidden) {
    setPanelVisible(true);
  }
}

// Lights one tab of the panel ("globe", "scene", "mode" or "info") and shows its rows. It does not
// change the view (see showView). Only the open tab is in the Tab order. The arrow keys go to the other
// tabs (see handleTabKey).
function showPanelTab(tabName) {
  openTab = tabName;
  for (const name of PANEL_TABS) {
    const tab = document.getElementById("tab-" + name);
    tab.setAttribute("aria-selected", String(name === tabName));
    tab.tabIndex = name === tabName ? 0 : -1;
    document.getElementById(TAB_ROWS[name]).hidden = TAB_ROWS[name] !== TAB_ROWS[tabName];
  }
  if (isViewTab(tabName)) {
    document.getElementById("world-rows").setAttribute("aria-labelledby", "tab-" + tabName);
  }
  // A key with the focus on a button that just hid, like a Sky button after G: the focus goes to the
  // open tab, not lost. The rows of a closed tab and the rows the globe hides are only invisible
  // (styles.css), so the check looks at what shows.
  const focused = document.activeElement;
  if (
    !demoPanel.hidden &&
    demoPanel.contains(focused) &&
    !focused.checkVisibility({ visibilityProperty: true })
  ) {
    document.getElementById("tab-" + tabName).focus();
  }
}

// A click, Enter or Space on a tab. Globe and Scene switch the view too.
function pickPanelTab(tabName) {
  if (isViewTab(tabName)) {
    showView(tabName);
  }
  showPanelTab(tabName);
}

// The keys on a tab, like the WAI-ARIA tabs pattern with manual activation: Left and Right move the
// focus to the tab before or after it (around at the ends), Home to the first tab, End to the last
// one. Enter or Space opens the tab with the focus. Manual, because the Globe and Scene tabs switch
// the view: with an arrow that opens each tab it passes, Left from Mode would show the scene and then
// the globe on the way to the Globe tab.
function handleTabKey(event) {
  const index = PANEL_TABS.indexOf(event.target.id.replace("tab-", ""));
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
  document.getElementById("tab-" + PANEL_TABS[newIndexes[event.key]]).focus();
}

function startPanel() {
  demoPanel.hidden = readSavedFlag(PANEL_HIDDEN_KEY) || isSmallScreen();
  showButton.hidden = !demoPanel.hidden;
  editButton.hidden = !isEditAllowed;

  startWorldTab();
  startTourRow();
  editButton.addEventListener("click", toggleEditMode);

  for (const name of PANEL_TABS) {
    document.getElementById("tab-" + name).addEventListener("click", () => pickPanelTab(name));
  }
  document.querySelector("#panel [role=tablist]").addEventListener("keydown", handleTabKey);
  rememberShownView();
  showPanelTab(lastShownView);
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
  followView();
  showWorldTab();
  showTourButtons();
  restPanelWhenIdle();
}

if (!isPanelOff()) {
  startPanel();
}
