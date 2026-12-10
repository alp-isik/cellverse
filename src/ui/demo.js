// The panel under the clock, for every visitor, with 2 tabs. The World tab moves, pauses and speeds up
// the page time (see time.js), so the clock and the background both follow it. It switches the season
// with ?season= in the address, and picks a test weather. The Mode tab picks the display mode (see
// look-tab.js).
// Hide hides it, and the browser remembers that, so the clock stays clean after a reload. Keys turns
// the single-key shortcuts off and on (WCAG 2.1.4), and the browser remembers that too. The Edit
// button shows only with ?edit in the address. ?panel=off leaves the panel out, for the screenshot,
// GIF and speed tools. With ?season= in the address, the page date moves to a day of that season,
// also without the panel.

import { getTestValue, setTestValue } from "../core/test-values.js";
import {
  getCurrentHour,
  getDateAtHour,
  getPageSpeed,
  getPageTime,
  getShownDate,
  resetPageTime,
  setPageSpeed,
  setPageTime,
  toShownTime,
} from "../core/time.js";
import {
  getMiddleMonthOfSeason,
  getSunDate,
  getSunTimes,
  getTestSeason,
  getTimeOfDay,
  place,
  wrapHour,
} from "../background/sky/sun.js";
import { getSkyColors } from "../background/sky/sky.js";
import {
  SCENES,
  getScenesOfSeason,
  getSeason,
  placeHasSeason,
} from "../background/world/season.js";
import {
  getSceneInView,
  getSeasonInView,
  getTourSpeed,
  isTourMode,
} from "../background/world/camera.js";
import { getTestWeatherKind, isWeatherPossible } from "../background/weather/weather.js";
import { isEditMode, setEditMode } from "./edit.js";
import { startLookTab, stepLookCellSize, stepLookMode } from "./look-tab.js";

const demoPanel = document.getElementById("demo-panel");
// The place name and the city search under it (see city-search.js).
const placeArea = document.getElementById("place-area");
const showButton = document.getElementById("demo-show");
const hideButton = document.getElementById("demo-hide");
const statusLabel = document.getElementById("demo-status");
const sunTimesLabel = document.getElementById("demo-sun-times");
const seasonButtons = document.querySelectorAll("[data-season]");
const jumpButtons = document.querySelectorAll("[data-jump]");
const speedButtons = document.querySelectorAll("[data-speed]");
const tourButtons = document.querySelectorAll("[data-tour]");
const weatherButtons = document.querySelectorAll("[data-weather]");
const nowButton = document.getElementById("demo-now");
const keysButton = document.getElementById("demo-keys");
const editButton = document.getElementById("demo-edit");
const infoButton = document.getElementById("demo-info");
const credits = document.getElementById("demo-credits");
const hourSlider = document.getElementById("demo-hour");
// The 2 tabs of the panel and their rows, in the order they stand.
const PANEL_TABS = ["world", "look"];
// The tab the arrow keys work in.
let openTab = "world";

// The number keys 1 to 4 pick a season. Key 0 is the Now button.
const SEASON_KEYS = { 1: "spring", 2: "summer", 3: "autumn", 4: "winter" };
const SEASON_KEY_TITLES = { spring: "Key 1", summer: "Key 2", autumn: "Key 3", winter: "Key 4" };

// The speed to go back to after a pause.
let speedBeforePause = 1;
let isDraggingSlider = false;
// The day and place the slider colors are for. The colors change only when one of them changes.
let sliderColorsKey = "";

// The key for "the panel is hidden" in the browser's storage (localStorage).
const PANEL_HIDDEN_KEY = "pixel-window-panel-hidden";
// The key for "the single-key shortcuts are off".
const KEYS_OFF_KEY = "pixel-window-keys-off";
let areKeysOn = true;
// The season and the month the page date was last moved to for ?season= (see followTestSeason).
let seasonDateKey = "";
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

// True when the browser saved "yes" for the key. The storage can be blocked, for example in a private
// window. Then it is false.
function isSavedYes(key) {
  try {
    if (localStorage.getItem(key) === "yes") {
      return true;
    }
    return false;
  } catch (error) {
    return false;
  }
}

// Saves "yes" for the key, or removes it. When the storage is blocked, it is not saved, and the page
// starts with the default again.
function saveYes(key, isYes) {
  try {
    if (isYes) {
      localStorage.setItem(key, "yes");
    } else {
      localStorage.removeItem(key);
    }
  } catch (error) {
    // Not saved.
  }
}

// Turns a decimal hour into "HH:MM", for example 13.5 into "13:30". A sunset after midnight, like 24.3
// near the midnight sun weeks, is "00:18".
function formatHour(hour) {
  const totalMinutes = Math.floor(wrapHour(hour) * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

// Turns a date into a short text, for example "Wed 18 Nov".
function formatDate(date) {
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// Moves the page time to an hour of the page's current day.
// An hour below 0 or above 24 moves into the day before or after.
function jumpToHour(hour) {
  setPageTime(getDateAtHour(getPageTime(), hour));
}

// On a day with no sunrise or no sunset near the poles, each time-of-day button jumps this many hours
// from midday: Day to the highest sun or the lightest hour, Night to midnight.
const POLAR_JUMP_HOURS_FROM_NOON = { dawn: -6, day: 0, dusk: 6, night: 12 };

// The hour each time-of-day button jumps to, from the day's real sunrise and sunset: Dawn to sunrise,
// Day to midday, Dusk to a quarter hour before sunset, Night to 01:00. It stays on the same date when
// the sunset is after midnight.
function getJumpHour(timeOfDay, sunTimes) {
  if (sunTimes.polar !== null) {
    return wrapHour(sunTimes.solarNoon + POLAR_JUMP_HOURS_FROM_NOON[timeOfDay]);
  }
  if (timeOfDay === "night") {
    return 1;
  }
  const halfDay = sunTimes.halfDayHours;
  const hoursFromNoon = { dawn: -halfDay, day: 0, dusk: halfDay - 0.25 };
  return wrapHour(sunTimes.solarNoon + hoursFromNoon[timeOfDay]);
}

function setSpeed(speed) {
  setPageSpeed(speed);
  if (speed > 0) {
    speedBeforePause = speed;
  }
  showActiveButtons();
}

function togglePause() {
  if (getPageSpeed() === 0) {
    setSpeed(speedBeforePause);
  } else {
    setSpeed(0);
  }
}

// The Now button: goes back to the real date, time and season, at normal speed, with the tour off.
function goToNow() {
  setTestValue("season", null);
  setTestValue("scene", null);
  setTestValue("tour", null);
  resetPageTime();
  speedBeforePause = 1;
  showActiveButtons();
}

// True when the page shows now: the real time at normal speed, the real season and no tour.
function isShowingNow() {
  if (getTestSeason() !== null || isTourMode()) {
    return false;
  }
  if (getPageSpeed() !== 1) {
    return false;
  }
  // The page time can be off by a few milliseconds after a change, so allow 1 second.
  if (Math.abs(getPageTime().getTime() - Date.now()) > 1000) {
    return false;
  }
  return true;
}

// Moves the page date to the 15th of the middle month of a season at the place (see
// getMiddleMonthOfSeason in sun.js), at the same time of day. Then the date in the panel belongs
// to the season.
function jumpToSeasonDate(season) {
  const now = getPageTime();
  const year = toShownTime(now).getFullYear();
  const month = getMiddleMonthOfSeason(season);
  setPageTime(getShownDate(year, month, 15, getCurrentHour(now)));
  seasonDateKey = season + " " + month;
}

// With ?season= in the address, the page date moves to the day of that season that the sun follows
// (see getSunDate in sun.js), like after a click on a season button. The middle month of a season
// changes when the place or its climate comes in, so this runs again a few times per second. It
// moves the date only when the season or its month changed, so the visitor can still move the time.
function followTestSeason() {
  const season = getTestSeason();
  if (season === null) {
    seasonDateKey = "";
    return;
  }
  if (season + " " + getMiddleMonthOfSeason(season) !== seasonDateKey) {
    jumpToSeasonDate(season);
  }
}

// Picking a season ends the tour, and moves the date to a day in that season. A season the place does
// not have has no button, and its key does nothing. A season with more than one scene, like summer in
// the tropics (the beach and the bay), shows a dot for each scene. Picking the shown season again goes
// on to its next scene, like the next slide.
function setSeason(season) {
  if (!placeHasSeason(season)) {
    return;
  }
  const scenes = getScenesOfSeason(season);
  const isSeasonShown = !isTourMode() && getSeason(getPageTime()) === season;
  if (isSeasonShown && scenes.length > 1) {
    const sceneIndex = scenes.indexOf(getSceneInView());
    pickScene(scenes[(sceneIndex + 1) % scenes.length]);
    return;
  }
  setTestValue("tour", null);
  setTestValue("season", season);
  setTestValue("scene", null);
  jumpToSeasonDate(season);
  showActiveButtons();
}

// A dot under a season button: the camera slides to that scene (see getRestIndex in camera.js). If the
// page shows another season, the date moves to the scene's season first.
function pickScene(sceneName) {
  const season = SCENES[sceneName].season;
  if (getSeason(getPageTime()) !== season) {
    setTestValue("season", season);
    jumpToSeasonDate(season);
  }
  setTestValue("tour", null);
  setTestValue("scene", sceneName);
  showActiveButtons();
}

// The dots under a season button, one for each scene of the season, and the filled one for the scene in
// view. A season with one scene has none. The dots are drawn again only when the scenes change.
function showSceneDots(button) {
  const season = button.dataset.season;
  const scenes = getScenesOfSeason(season);
  let dots = button.querySelector(".scene-dots");
  if (scenes.length < 2) {
    if (dots !== null) {
      dots.remove();
    }
    button.title = SEASON_KEY_TITLES[season];
    return;
  }
  if (dots === null || dots.dataset.scenes !== scenes.join(" ")) {
    if (dots !== null) {
      dots.remove();
    }
    dots = document.createElement("span");
    dots.className = "scene-dots";
    dots.dataset.scenes = scenes.join(" ");
    // The button names the scenes, so the dots are only a picture for a screen reader.
    dots.setAttribute("aria-hidden", "true");
    scenes.forEach((sceneName) => {
      const dot = document.createElement("span");
      dot.className = "scene-dot";
      dot.dataset.scene = sceneName;
      dots.append(dot);
    });
    button.append(dots);
  }
  const sceneInView = getSceneInView();
  dots.querySelectorAll(".scene-dot").forEach((dot) => {
    dot.classList.toggle("current", dot.dataset.scene === sceneInView);
  });
  const titles = scenes.map((sceneName) => SCENES[sceneName].title).join(", ");
  button.title = `${SEASON_KEY_TITLES[season]}. Scenes: ${titles}. Press again for the next one.`;
}

// The Weather row: "" is the real weather, the others are for testing (see weather.js). A weather that
// never happens at the place has no button.
function setTestWeather(kind) {
  if (kind !== "" && !isWeatherPossible(kind)) {
    return;
  }
  if (kind === "") {
    setTestValue("weather", null);
  } else {
    setTestValue("weather", kind);
  }
  showActiveButtons();
}

// The Edit button and key E: turns the edit mode on or off (see edit.js).
function toggleEditMode() {
  setEditMode(!isEditMode());
  showActiveButtons();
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
  saveYes(PANEL_HIDDEN_KEY, !isVisible);
}

// The Keys button: turns the single-key shortcuts off and on. Without them, the key hints go away too
// (see .keys-off in styles.css).
function setKeysOn(isOn) {
  areKeysOn = isOn;
  keysButton.setAttribute("aria-pressed", String(isOn));
  document.body.classList.toggle("keys-off", !isOn);
  saveYes(KEYS_OFF_KEY, !isOn);
}

// In tour mode (?tour=slow or ?tour=fast in the address), the camera glides around the whole world
// (see camera.js). tourSpeed "paused" stops it where it is, and "" ends the tour.
// The tour does not change the day speed.
function setTour(tourSpeed) {
  if (tourSpeed === "") {
    setTestValue("tour", null);
  } else {
    setTestValue("tour", tourSpeed);
  }
  showActiveButtons();
}

// Key T: starts a slow tour, or ends the tour.
function toggleTour() {
  if (isTourMode()) {
    setTour("");
  } else {
    setTour("slow");
  }
}

function showActiveButtons() {
  // During the tour, no season button is lit, because the camera shows all of them.
  // With the real season, none is lit either. The Now button shows that (see updatePanel).
  const activeSeason = getTestSeason();
  seasonButtons.forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(!isTourMode() && button.dataset.season === activeSeason),
    );
  });
  let activeTour = getTourSpeed();
  if (activeTour === null) {
    activeTour = "";
  }
  tourButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.tour === activeTour));
  });
  speedButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.speed) === getPageSpeed()));
  });
  editButton.setAttribute("aria-pressed", String(isEditMode()));
  let activeWeather = getTestWeatherKind();
  if (activeWeather === null) {
    activeWeather = "";
  }
  weatherButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.weather === activeWeather));
  });
}

// Colors the hour slider like the sky over the day, with the sky color at the horizon.
// It uses the same fades as the background, so the slider shows when each change starts.
function colorHourSlider(sunTimes) {
  const colorStops = [];
  for (let hour = 0; hour <= 24; hour += 0.25) {
    const skyBands = getSkyColors(hour, sunTimes).bands;
    const horizonColor = skyBands[skyBands.length - 1];
    colorStops.push(`${horizonColor} ${(hour / 24) * 100}%`);
  }
  hourSlider.style.background = `linear-gradient(to right, ${colorStops.join(", ")})`;
}

// The season the camera shows, for the status line, with the scene in view when the season has more
// than one, like "summer, bay".
function getSeasonAndScene(now) {
  const season = getSeasonInView(now);
  const sceneInView = getSceneInView();
  if (
    getScenesOfSeason(season).length < 2 ||
    sceneInView === null ||
    SCENES[sceneInView].season !== season
  ) {
    return season;
  }
  return season + ", " + SCENES[sceneInView].title.toLowerCase();
}

// The sun times for the panel, like "sunrise 08:12, sunset 16:02". Near the poles, some days have none.
function getSunTimesText(sunTimes) {
  if (sunTimes.polar === "night") {
    return "polar night: the sun does not rise today";
  }
  if (sunTimes.polar === "day") {
    return "midnight sun: the sun does not set today";
  }
  return `sunrise ${formatHour(sunTimes.sunrise)}, sunset ${formatHour(sunTimes.sunset)}`;
}

// Shows the page time, the season, the time of day and the sun times. Runs 5 times per second.
function updatePanel() {
  const now = getPageTime();
  const hour = getCurrentHour(now);
  const sunDate = getSunDate(now);
  const sunTimes = getSunTimes(sunDate, place.latitude, place.longitude);
  const timeOfDay = getTimeOfDay(hour, sunTimes);

  // A picked season that the new place does not have, like winter after a search for Istanbul, goes
  // back to the real season.
  const testSeason = getTestSeason();
  if (testSeason !== null && !placeHasSeason(testSeason)) {
    setTestValue("season", null);
    showActiveButtons();
  }
  // Only the seasons of the place have a button (see climate.js).
  seasonButtons.forEach((button) => {
    button.hidden = !placeHasSeason(button.dataset.season);
    showSceneDots(button);
  });
  // The same for the weather: a picked weather that never happens at the new place, like snow after a
  // search for Singapore, goes back to the real weather, and it has no button there.
  const testWeather = getTestValue("weather");
  if (testWeather !== null && !isWeatherPossible(testWeather)) {
    setTestValue("weather", null);
    showActiveButtons();
  }
  weatherButtons.forEach((button) => {
    button.hidden = button.dataset.weather !== "" && !isWeatherPossible(button.dataset.weather);
  });

  statusLabel.textContent = `${formatDate(now)} ${formatHour(hour)}, ${getSeasonAndScene(now)}, ${timeOfDay}`;
  sunTimesLabel.textContent = getSunTimesText(sunTimes);

  jumpButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.jump === timeOfDay));
  });
  // The page time moves away from now on its own, for example after a pause, so this check runs here.
  nowButton.setAttribute("aria-pressed", String(isShowingNow()));

  if (!isDraggingSlider) {
    hourSlider.value = hour;
  }
  // A screen reader reads the hour as a time, like "13:30", not as "13.5".
  hourSlider.setAttribute("aria-valuetext", formatHour(hour));
  const colorsKey = `${sunDate.toDateString()} ${place.latitude} ${place.longitude}`;
  if (colorsKey !== sliderColorsKey) {
    colorHourSlider(sunTimes);
    sliderColorsKey = colorsKey;
  }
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
  } else if ((event.key === "e" || event.key === "E") && isEditAllowed) {
    toggleEditMode();
  } else if (event.key === "0") {
    goToNow();
  } else if (Object.hasOwn(SEASON_KEYS, event.key)) {
    setSeason(SEASON_KEYS[event.key]);
  } else if (event.key === "w" || event.key === "W") {
    openPanelTab("world");
  } else if (event.key === "m" || event.key === "M") {
    openPanelTab("look");
  }
}

// The arrow keys work in the open tab, also while the panel is hidden. World: Left and Right move
// 1 hour. Mode: Up and Down pick the mode, Left and Right the cell size.
function handleArrowKey(event) {
  // Stops the page from scrolling.
  event.preventDefault();
  if (openTab === "world") {
    const hour = getCurrentHour(getPageTime());
    if (event.key === "ArrowLeft") {
      jumpToHour(hour - 1);
    } else if (event.key === "ArrowRight") {
      jumpToHour(hour + 1);
    }
    return;
  }
  if (event.key === "ArrowUp") {
    stepLookMode(-1);
  } else if (event.key === "ArrowDown") {
    stepLookMode(1);
  } else if (event.key === "ArrowLeft") {
    stepLookCellSize(-1);
  } else if (event.key === "ArrowRight") {
    stepLookCellSize(1);
  }
}

// W and M show the panel too, if it was hidden.
function openPanelTab(tabName) {
  showPanelTab(tabName);
  if (demoPanel.hidden) {
    setPanelVisible(true);
  }
}

// Shows the rows of one tab of the panel: "world" or "look" (the Mode tab). Only the open tab is in
// the Tab order. The arrow keys go to the other tabs (see handleTabKey).
function showPanelTab(tabName) {
  openTab = tabName;
  for (const name of PANEL_TABS) {
    const tab = document.getElementById("tab-" + name);
    tab.setAttribute("aria-selected", String(name === tabName));
    tab.tabIndex = name === tabName ? 0 : -1;
    document.getElementById(name + "-rows").hidden = name !== tabName;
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

// The i button shows the data sources under the last row, and hides them again.
function toggleCredits() {
  credits.hidden = !credits.hidden;
  infoButton.setAttribute("aria-expanded", String(!credits.hidden));
}

function startPanel() {
  demoPanel.hidden = isSavedYes(PANEL_HIDDEN_KEY) || isSmallScreen();
  showButton.hidden = !demoPanel.hidden;
  editButton.hidden = !isEditAllowed;

  seasonButtons.forEach((button) => {
    // A click on a dot picks that scene. A click anywhere else on the button picks the season.
    button.addEventListener("click", (event) => {
      const dot = event.target.closest(".scene-dot");
      if (dot !== null) {
        pickScene(dot.dataset.scene);
      } else {
        setSeason(button.dataset.season);
      }
    });
  });
  tourButtons.forEach((button) => {
    button.addEventListener("click", () => setTour(button.dataset.tour));
  });

  jumpButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const sunTimes = getSunTimes(getSunDate(getPageTime()), place.latitude, place.longitude);
      jumpToHour(getJumpHour(button.dataset.jump, sunTimes));
    });
  });

  speedButtons.forEach((button) => {
    button.addEventListener("click", () => setSpeed(Number(button.dataset.speed)));
  });

  nowButton.addEventListener("click", goToNow);
  weatherButtons.forEach((button) => {
    button.addEventListener("click", () => setTestWeather(button.dataset.weather));
  });
  editButton.addEventListener("click", toggleEditMode);

  hourSlider.addEventListener("pointerdown", () => {
    isDraggingSlider = true;
  });
  // On the page, not on the slider: the mouse or the finger can leave the slider before the drag ends.
  for (const eventName of ["pointerup", "pointercancel"]) {
    window.addEventListener(eventName, () => {
      isDraggingSlider = false;
    });
  }
  hourSlider.addEventListener("input", () => jumpToHour(Number(hourSlider.value)));

  infoButton.addEventListener("click", toggleCredits);
  for (const name of PANEL_TABS) {
    document.getElementById("tab-" + name).addEventListener("click", () => showPanelTab(name));
  }
  document.querySelector("#demo-panel [role=tablist]").addEventListener("keydown", handleTabKey);
  showPanelTab(openTab);
  setKeysOn(!isSavedYes(KEYS_OFF_KEY));
  keysButton.addEventListener("click", () => setKeysOn(!areKeysOn));
  startLookTab();
  hideButton.addEventListener("click", () => setPanelVisible(false));
  showButton.addEventListener("click", () => setPanelVisible(true));
  document.addEventListener("keydown", handleKey);

  showActiveButtons();
  updatePanel();
  setInterval(updatePanel, 200);
  // Once more right after the first frames, when the camera stands on its scene, so the dots and the
  // status show it at once (see getSceneInView in camera.js).
  requestAnimationFrame(() => requestAnimationFrame(updatePanel));
}

followTestSeason();
setInterval(followTestSeason, 200);
if (!isPanelOff()) {
  startPanel();
}
