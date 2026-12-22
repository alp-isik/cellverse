// The one menu of the page, in the lower right corner, for every visitor. It is closed until somebody opens it, with
// its button or with a key, and goes away by itself (see menu-rest.js). It has 4 tabs: Globe and Scene, which share
// the rows of the time (see world-tab.js, tour-row.js and sky-row.js), Mode, which says how the picture looks (see
// mode-tab.js and painted-rows.js), and Settings, with the time format, the keys and About. This file opens
// and closes the menu, opens the tabs, switches the view, and handles the keys.
// The Globe and Scene tabs are also the switch of the view (see globe.js), and the lit one always matches the view on
// the screen: a change of the view from elsewhere, like a click on a city of the globe, lights the other one. The globe
// hides the rows that only change the scene.
// The Keys button turns the single-key shortcuts off and on (WCAG 2.1.4), and the browser remembers that.
// ?menu=off leaves the menu out, for the screenshot, GIF and speed tools.

import { readSavedFlag, saveFlag } from "../../core/storage.js";
import { getTestValue } from "../../core/test-values.js";
import { moveHours } from "../../core/time.js";
import { setAboutOpen, startAboutRow } from "./about-row.js";
import { startLookTab, stepLookCellSize, stepLookMode } from "./mode-tab.js";
import { restWhenIdle, startMenuRest } from "./menu-rest.js";
import { startPaintedRows } from "./painted-rows.js";
import { dropWeatherThePlaceLacks, stepWeather } from "./sky-row.js";
import { startTimeFormatRow } from "./time-format-row.js";
import { endTour, showTourButtons, startTourRow, toggleTour } from "./tour-row.js";
import {
  dropSeasonThePlaceLacks,
  goToNow,
  setSeason,
  showActiveButtons,
  showWorldTab,
  startWorldTab,
  togglePause,
} from "./world-tab.js";
import { isGlobeChosen, setGlobeShown, turnViewBy } from "../../world/globe/globe.js";
import { toggleSound } from "../sound-button.js";

const menu = document.getElementById("menu");
const menuButton = document.getElementById("menu-button");
// The city search over the place name (see city-search.js).
const citySearch = document.getElementById("city-search");
const keysButton = document.getElementById("menu-keys");
// The 4 tabs of the menu, in the order they stand, and the id of the rows each one shows. Globe and
// Scene share their rows.
const MENU_TABS = ["globe", "scene", "mode", "settings"];
const TAB_ROWS = {
  globe: "world-rows",
  scene: "world-rows",
  mode: "mode-rows",
  settings: "settings-rows",
};
// The open tab, which the arrow keys work in. startMenu sets it to the view on the screen.
let openTab = "scene";
// The picked view at the last update of the menu: "globe" or "scene".
let lastShownView = "scene";

// The number keys 1 to 4 pick a season. Key 0 is the Now button.
const SEASON_KEYS = { 1: "spring", 2: "summer", 3: "autumn", 4: "winter" };
// Shift and an arrow turn the globe by this much: 15 degrees of longitude is one hour of the sun.
const GLOBE_KEY_STEP_DEGREES = 15;
// The key for "the single-key shortcuts are off" in the browser's storage (localStorage).
const KEYS_OFF_KEY = "pixel-window-keys-off";
let areKeysOn = true;

function isMenuOff() {
  if (getTestValue("menu") === "off") {
    return true;
  }
  return false;
}

function isViewTab(tabName) {
  if (tabName === "globe" || tabName === "scene") {
    return true;
  }
  return false;
}

// The picked view: "globe" or "scene". It changes at the press, also while the way to it still runs
// (see globe-transition.js), so the lit tab follows the press at once.
function getShownView() {
  if (isGlobeChosen()) {
    return "globe";
  }
  return "scene";
}

// The Globe and Scene tabs and the keys G and S: show the globe or the scene. Opening the globe ends
// the tour. The view changes only through setGlobeShown (see globe.js), and only when it is another
// view, so a click on the open tab does not stop a turn of the globe.
function showView(view) {
  const wantsGlobe = view === "globe";
  if (wantsGlobe) {
    endTour();
  }
  if (isGlobeChosen() !== wantsGlobe) {
    setGlobeShown(wantsGlobe);
  }
  // The menu made this change, so followView must not take it for a change from elsewhere.
  rememberShownView();
}

// Key G and the globe button (see globe-button.js): the globe, or the scene when the visitor picked the globe. It flips the visitor's pick, not
// the view on the screen: G on the way into the scene turns the pick of the globe back on.
export function toggleView() {
  const view = isGlobeChosen() ? "scene" : "globe";
  showView(view);
  showMenuTab(view);
}

// Notes the picked view. The class globe-picked hides the rows that only change the scene (see
// menu.css).
function rememberShownView() {
  lastShownView = getShownView();
  menu.classList.toggle("globe-picked", lastShownView === "globe");
}

// The view can change outside the menu: a click on a city of the globe, or "Go to my location". Then the other view
// tab lights. Runs 5 times per second. With Mode or the settings open, the open tab stays.
function followView() {
  const view = getShownView();
  if (view === lastShownView) {
    return;
  }
  rememberShownView();
  if (isViewTab(openTab)) {
    showMenuTab(view);
  }
}

function setMenuOpen(isOpen) {
  const hadFocus = menu.contains(document.activeElement);
  menu.hidden = !isOpen;
  menuButton.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    updateMenu();
  } else if (hadFocus) {
    // Else a keyboard visitor starts at the top of the page.
    menuButton.focus({ preventScroll: true });
  }
}

// The Keys button in the settings tab: turns the single-key shortcuts off and on. Without them, the
// key hints go away too (see .keys-off in menu.css).
function setKeysOn(isOn) {
  areKeysOn = isOn;
  keysButton.setAttribute("aria-pressed", String(isOn));
  keysButton.textContent = isOn ? "On" : "Off";
  document.body.classList.toggle("keys-off", !isOn);
  saveFlag(KEYS_OFF_KEY, !isOn);
}

function handleKey(event) {
  // Escape is no shortcut of a letter: it closes the menu also with the keys off.
  if (event.key === "Escape" && !menu.hidden && !event.defaultPrevented) {
    setMenuOpen(false);
    return;
  }
  if (!areKeysOn) {
    return;
  }
  // Not a key typed in the city search, a key that another part of the page already used (the arrows on
  // the hour slider), nor a browser shortcut like Ctrl+0 or Alt+Left.
  if (
    citySearch.contains(event.target) ||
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
    setMenuOpen(menu.hidden);
  } else if (key === "a") {
    toggleSound();
  } else if (key === "g") {
    toggleView();
  } else if (key === "s") {
    showView("scene");
    openMenuTab("scene");
  } else if (key === "m") {
    openMenuTab("mode");
  } else if (key === "o" || key === "i") {
    // Both open the settings tab: O with the settings, I with About (the info).
    openMenuTab("settings");
    setAboutOpen(key === "i");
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

// The arrow keys work in the open tab, also while the menu is closed. Globe and Scene: Left and Right
// move 1 hour, and in the Scene tab, Up and Down step through the Sky row. Mode: Up and Down pick the
// mode, Left and Right the cell size. The settings tab has none. In the Globe view, Shift and an
// arrow turn the globe, in every tab.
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
      moveHours(step);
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

// S, M, O and I open the menu too, if it was closed. G does not: it is the switch of the view.
function openMenuTab(tabName) {
  showMenuTab(tabName);
  if (menu.hidden) {
    setMenuOpen(true);
  }
}

// Lights one tab of the menu ("globe", "scene", "mode" or "settings") and shows its rows. It does
// not change the view (see showView). Only the open tab is in the Tab order. The arrow keys go to the other
// tabs (see handleTabKey).
function showMenuTab(tabName) {
  openTab = tabName;
  for (const name of MENU_TABS) {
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
  // (menu.css), so the check looks at what shows.
  const focused = document.activeElement;
  if (
    !menu.hidden &&
    menu.contains(focused) &&
    !focused.checkVisibility({ visibilityProperty: true })
  ) {
    document.getElementById("tab-" + tabName).focus();
  }
}

// A click, Enter or Space on a tab. Globe and Scene switch the view too.
function pickMenuTab(tabName) {
  if (isViewTab(tabName)) {
    showView(tabName);
  }
  showMenuTab(tabName);
}

// The keys on a tab, like the WAI-ARIA tabs pattern with manual activation: Left and Right move the
// focus to the tab before or after it (around at the ends), Home to the first tab, End to the last
// one. Enter or Space opens the tab with the focus. Manual, because the Globe and Scene tabs switch
// the view: with an arrow that opens each tab it passes, Left from Mode would show the scene and then
// the globe on the way to the Globe tab.
function handleTabKey(event) {
  const index = MENU_TABS.indexOf(event.target.id.replace("tab-", ""));
  const count = MENU_TABS.length;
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
  document.getElementById("tab-" + MENU_TABS[newIndexes[event.key]]).focus();
}

// A press on the picture closes the menu, like a click beside a list.
function closeOnPressOutside(event) {
  if (!menu.hidden && !menu.contains(event.target) && !menuButton.contains(event.target)) {
    setMenuOpen(false);
  }
}

function startMenu() {
  startWorldTab();
  startTourRow();

  for (const name of MENU_TABS) {
    document.getElementById("tab-" + name).addEventListener("click", () => pickMenuTab(name));
  }
  menu.querySelector("[role=tablist]").addEventListener("keydown", handleTabKey);
  rememberShownView();
  showMenuTab(lastShownView);
  setKeysOn(!readSavedFlag(KEYS_OFF_KEY));
  keysButton.addEventListener("click", () => setKeysOn(!areKeysOn));
  startTimeFormatRow();
  startAboutRow();
  startLookTab();
  startPaintedRows();
  menuButton.addEventListener("click", () => setMenuOpen(menu.hidden));
  document.addEventListener("pointerdown", closeOnPressOutside);
  document.addEventListener("keydown", handleKey);
  startMenuRest(() => setMenuOpen(false));

  showActiveButtons();
  updateMenu();
  setInterval(updateMenu, 200);
  // Once more right after the first frames, when the camera stands on its scene, so the dots and the
  // status show it at once (see getSceneInView in camera.js).
  requestAnimationFrame(() => requestAnimationFrame(updateMenu));
}

// Runs 5 times per second, also while the menu is closed: a season or a weather that the place does not have goes
// back to the real one.
function updateMenu() {
  dropSeasonThePlaceLacks();
  dropWeatherThePlaceLacks();
  followView();
  if (!menu.hidden) {
    showWorldTab();
    showTourButtons();
  }
  restWhenIdle();
}

if (isMenuOff()) {
  menuButton.hidden = true;
} else {
  startMenu();
}
