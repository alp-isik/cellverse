// The one menu of the page, over the round buttons in the lower right corner. It is closed until somebody opens it, with its
// button or with H, and goes away by itself (see menu-rest.js). One page has the scene, the time, the season and the weather
// (see scene-row.js, time-row.js, season-row.js and weather-row.js), and "More" has the rest: the speed, the tour,
// the picture, the clock, the keys and About. On the globe, the season and the weather are not there. This file opens and closes
// the menu, and handles the keys.
// The Keys button turns the single-key shortcuts off and on (WCAG 2.1.4), and the browser remembers that.
// ?menu=off leaves the menu and the round buttons out, for the screenshot, GIF and speed tools.

import { readSavedFlag, saveFlag } from "../../core/storage.js";
import { getTestValue } from "../../core/test-values.js";
import { getCurrentHour, getPageTime, moveHours } from "../../core/time.js";
import { getPlaceSunTimes, isSunUp } from "../../world/sky/sun.js";
import { isGlobeChosen, setGlobeShown, turnViewBy } from "../../world/globe/globe.js";
import { zoomGlobeWithKey } from "../globe-zoom-input.js";
import { stepShownScene } from "../scene-switch.js";
import { toggleSound } from "../sound-button.js";
import { setAboutOpen, startAboutRow } from "./about-row.js";
import { goBackToNow, showBackToNow, startBackToNow } from "./back-to-now.js";
import { restWhenIdle, startMenuRest } from "./menu-rest.js";
import { startQualityRow } from "./quality-row.js";
import { showSceneRow, startSceneRow } from "./scene-row.js";
import { dropSeasonThePlaceLacks, setSeason, showSeasonRow, startSeasonRow } from "./season-row.js";
import { startTimeFormatRow } from "./time-format-row.js";
import { showTimeRow, startTimeRow, togglePause } from "./time-row.js";
import { showShareButton, startShareButton } from "./share-button.js";
import { endTour, showTourRow, startTourRow, toggleTour } from "./tour-row.js";
import {
  dropWeatherThePlaceLacks,
  showWeatherRow,
  startWeatherRow,
  stepWeather,
} from "./weather-row.js";

const menu = document.getElementById("menu");
const menuButton = document.getElementById("menu-button");
const mainPage = document.getElementById("menu-main");
const morePage = document.getElementById("menu-extra");
const moreButton = document.getElementById("menu-more");
const backButton = document.getElementById("menu-back");
// The city search over the place name (see city-search.js).
const citySearch = document.getElementById("city-search");
const keysButton = document.getElementById("menu-keys");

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

// Key G and the globe button (see globe-button.js). It flips the visitor's pick, not the view on the screen: G on the way down
// into the scene turns the pick of the globe back on.
export function toggleView() {
  const wantsGlobe = !isGlobeChosen();
  if (wantsGlobe) {
    endTour();
  }
  setGlobeShown(wantsGlobe);
  updateMenu();
}

function setMenuOpen(isOpen) {
  const hadFocus = menu.contains(document.activeElement);
  menu.hidden = !isOpen;
  menuButton.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    showPage("main");
    updateMenu();
  } else if (hadFocus) {
    // Else a keyboard visitor starts at the top of the page.
    menuButton.focus({ preventScroll: true });
  }
}

export function openMenu() {
  setMenuOpen(true);
}

// On a small screen, the open menu hides the title with the city search (see home-button.js).
export function closeMenu() {
  setMenuOpen(false);
}

// "main" or "more".
function showPage(name) {
  mainPage.hidden = name !== "main";
  morePage.hidden = name !== "more";
  setAboutOpen(false);
}

function setKeysOn(isOn) {
  areKeysOn = isOn;
  keysButton.setAttribute("aria-pressed", String(isOn));
  keysButton.textContent = isOn ? "On" : "Off";
  document.body.classList.toggle("keys-off", !isOn);
  saveFlag(KEYS_OFF_KEY, !isOn);
}

// Shift and an arrow: the view moves one step that way, so Shift+Right shows more of the east.
function turnGlobeWithKey(key) {
  const steps = {
    ArrowLeft: [-GLOBE_KEY_STEP_DEGREES, 0],
    ArrowRight: [GLOBE_KEY_STEP_DEGREES, 0],
    ArrowUp: [0, GLOBE_KEY_STEP_DEGREES],
    ArrowDown: [0, -GLOBE_KEY_STEP_DEGREES],
  };
  turnViewBy(...steps[key]);
}

// Left and Right move 1 hour, Up and Down step through the weather.
function handleArrowKey(event) {
  // Stops the page from scrolling.
  event.preventDefault();
  if (event.shiftKey && isGlobeChosen()) {
    turnGlobeWithKey(event.key);
  } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    moveHours(event.key === "ArrowLeft" ? -1 : 1);
  } else if (!isGlobeChosen()) {
    stepWeather(event.key === "ArrowUp" ? -1 : 1);
  }
}

const KEYS = {
  h: () => setMenuOpen(menu.hidden),
  g: toggleView,
  a: toggleSound,
  0: goBackToNow,
  " ": togglePause,
};
// The globe has no scene, no season and no weather.
const SCENE_KEYS = {
  t: toggleTour,
  n: () => stepShownScene(1),
  p: () => stepShownScene(-1),
  1: () => setSeason(SEASON_KEYS[1]),
  2: () => setSeason(SEASON_KEYS[2]),
  3: () => setSeason(SEASON_KEYS[3]),
  4: () => setSeason(SEASON_KEYS[4]),
};
// The keys that turn something on and off. While one stays down, the browser sends it again and again, and it would flicker.
const SWITCH_KEYS = ["h", "g", "a", " ", "t"];
// The = is the + of many keyboards without Shift.
const GLOBE_KEYS = {
  "+": () => zoomGlobeWithKey(1),
  "=": () => zoomGlobeWithKey(1),
  "-": () => zoomGlobeWithKey(-1),
};

// True for a key typed in the city search, one that another part of the page already used (the arrows on the line of the day),
// and a browser shortcut like Ctrl+0 or Alt+Left.
function isKeyOfOthers(event) {
  return (
    citySearch.contains(event.target) ||
    event.defaultPrevented ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  );
}

function handleKey(event) {
  // Escape is no shortcut of a letter: it closes the menu also with the keys off.
  if (event.key === "Escape" && !menu.hidden && !event.defaultPrevented) {
    setMenuOpen(false);
    return;
  }
  // Enter on a button presses the button. While it stays down, the browser would press it again and again, and after a city of the
  // globe or More also the button that has the focus next.
  if (event.key === "Enter" && event.repeat && event.target instanceof HTMLButtonElement) {
    event.preventDefault();
    return;
  }
  // Space on a button presses the button.
  const isPress = event.key === " " && event.target instanceof HTMLButtonElement;
  if (!areKeysOn || isPress || isKeyOfOthers(event)) {
    return;
  }
  if (event.key.startsWith("Arrow")) {
    handleArrowKey(event);
    return;
  }
  const key = event.key.toLowerCase();
  const action = KEYS[key] ?? (isGlobeChosen() ? GLOBE_KEYS : SCENE_KEYS)[key];
  if (action === undefined) {
    return;
  }
  // Stops the page from scrolling down with Space.
  event.preventDefault();
  if (event.repeat && SWITCH_KEYS.includes(key)) {
    return;
  }
  action();
  updateMenu();
}

// A press on the picture closes the menu, like a click beside a list. The arrows, the globe and the own place change what shows,
// so the menu stays.
function closeOnPressOutside(event) {
  const isOnControl = event.target.closest("#menu, #corner") !== null;
  if (!menu.hidden && !isOnControl) {
    setMenuOpen(false);
  }
}

// Runs 5 times a second, also while the menu is closed: a season or a weather that the place does not have goes back to the
// real one.
function updateMenu() {
  dropSeasonThePlaceLacks();
  dropWeatherThePlaceLacks();
  if (!menu.hidden) {
    menu.classList.toggle("on-globe", isGlobeChosen());
    const now = getPageTime();
    showSceneRow();
    showTimeRow();
    showSeasonRow();
    showWeatherRow(!isSunUp(getCurrentHour(now), getPlaceSunTimes(now)));
    showTourRow();
    showBackToNow();
    showShareButton();
  }
  restWhenIdle();
}

function startMenu() {
  startSceneRow();
  startTimeRow();
  startSeasonRow();
  startWeatherRow();
  startTourRow();
  startQualityRow();
  startTimeFormatRow();
  startAboutRow();
  startShareButton();
  startBackToNow(updateMenu);
  setKeysOn(!readSavedFlag(KEYS_OFF_KEY));
  keysButton.addEventListener("click", () => setKeysOn(!areKeysOn));
  menuButton.addEventListener("click", () => setMenuOpen(menu.hidden));
  moreButton.addEventListener("click", () => {
    showPage("more");
    backButton.focus({ preventScroll: true });
  });
  backButton.addEventListener("click", () => {
    showPage("main");
    moreButton.focus({ preventScroll: true });
  });
  document.addEventListener("pointerdown", closeOnPressOutside);
  document.addEventListener("keydown", handleKey);
  startMenuRest(() => setMenuOpen(false));
  updateMenu();
  setInterval(updateMenu, 200);
}

if (isMenuOff()) {
  document.getElementById("corner").hidden = true;
} else {
  startMenu();
}
