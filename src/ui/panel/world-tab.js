// The World tab of the panel (see panel.js). It moves, pauses and speeds up the page time (see time.js),
// so the clock and the background both follow it. It switches the season with ?season= in the address,
// starts and stops the tour, and picks a test weather. Its status line shows the date, the season and
// the sun times. With ?season= in the address, the page date moves to a day of that season, also
// without the panel.

import { getTestValue, setTestValue } from "../../core/test-values.js";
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
} from "../../core/time.js";
import {
  getMiddleMonthOfSeason,
  getPlaceSunTimes,
  getSunDate,
  getTestSeason,
  getTimeOfDay,
  wrapHour,
} from "../../background/sky/sun.js";
import { place } from "../../place/place.js";
import { getSkyColors } from "../../background/sky/sky-colors.js";
import { getSeason, placeHasSeason } from "../../background/world/season.js";
import { SCENES, getScenesOfSeason } from "../../background/world/scenes.js";
import {
  getSceneInView,
  getSeasonInView,
  getTourSpeed,
  isTourMode,
} from "../../background/world/camera.js";
import { getTestWeatherKind, isWeatherPossible } from "../../background/weather/weather.js";
import { isGlobeChosen, isGlobeShown, setGlobeShown } from "../../background/globe/globe.js";
import { formatTimeOfDay } from "../visitor-format.js";

const statusLabel = document.getElementById("panel-status");
const sunTimesLabel = document.getElementById("panel-sun-times");
const seasonButtons = document.querySelectorAll("[data-season]");
const jumpButtons = document.querySelectorAll("[data-jump]");
const speedButtons = document.querySelectorAll("[data-speed]");
const tourButtons = document.querySelectorAll("[data-tour]");
const weatherButtons = document.querySelectorAll("[data-weather]");
const viewButtons = document.querySelectorAll("[data-view]");
const nowButton = document.getElementById("panel-now");
const hourSlider = document.getElementById("panel-hour");

// The key of each season button, for its title. The keys are in panel.js.
const SEASON_KEY_TITLES = { spring: "Key 1", summer: "Key 2", autumn: "Key 3", winter: "Key 4" };

// The speed to go back to after a pause.
let speedBeforePause = 1;
let isDraggingSlider = false;

// The day and place the slider colors are for. The colors change only when one of them changes.
let sliderColorsKey = "";

// The season and the month the page date was last moved to for ?season= (see followTestSeason).
let seasonDateKey = "";

// The minute of the day of a decimal hour, 0 to 1439. It rounds to whole milliseconds first, because
// wrapHour leaves a tiny error: 1.65 comes out as 1.6499999999999986, and would floor to 01:38.
function getMinuteOfDay(hour) {
  const milliseconds = Math.round(wrapHour(hour) * 3600000);
  return Math.floor(milliseconds / 60000) % 1440;
}

// Turns a decimal hour into a time of day in the visitor's own style, for example 13.5 into "13:30" or
// "1:30 PM". A sunset after midnight, like 24.3 near the midnight sun weeks, is "00:18" or "12:18 AM".
function formatHour(hour) {
  const totalMinutes = getMinuteOfDay(hour);
  return formatTimeOfDay(Math.floor(totalMinutes / 60), totalMinutes % 60);
}

// Turns a date into a short text, for example "Wed 18 Nov".
function formatDate(date) {
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// Moves the page time to an hour of the page's current day.
// An hour below 0 or above 24 moves into the day before or after.
export function jumpToHour(hour) {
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

export function togglePause() {
  if (getPageSpeed() === 0) {
    setSpeed(speedBeforePause);
  } else {
    setSpeed(0);
  }
}

// The Now button: goes back to the real date, time and season, at normal speed, with the tour off.
export function goToNow() {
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
export function setSeason(season) {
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

// The View row and key G: the scene, or the Globe view (see globe.js).
function setView(view) {
  setGlobeShown(view === "globe");
  showActiveButtons();
}

// It flips the visitor's pick, not the view on the screen: the edit mode always shows the scene.
export function toggleGlobe() {
  setView(isGlobeChosen() ? "scene" : "globe");
}

// Key T: starts a slow tour, or ends the tour.
export function toggleTour() {
  if (isTourMode()) {
    setTour("");
  } else {
    setTour("slow");
  }
}

export function showActiveButtons() {
  // During the tour, no season button is lit, because the camera shows all of them.
  // With the real season, none is lit either. The Now button shows that (see showWorldTab).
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
  let activeWeather = getTestWeatherKind();
  if (activeWeather === null) {
    activeWeather = "";
  }
  weatherButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.weather === activeWeather));
  });
  const activeView = isGlobeShown() ? "globe" : "scene";
  viewButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.view === activeView));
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

// A picked season or weather that the place does not have, like winter after a search for Istanbul or
// snow after a search for Singapore, goes back to the real one. Runs 5 times per second (see panel.js).
export function dropTestValuesThePlaceLacks() {
  const testSeason = getTestSeason();
  if (testSeason !== null && !placeHasSeason(testSeason)) {
    setTestValue("season", null);
    showActiveButtons();
  }
  const testWeather = getTestValue("weather");
  if (testWeather !== null && !isWeatherPossible(testWeather)) {
    setTestValue("weather", null);
    showActiveButtons();
  }
}

// Shows the page time, the season, the time of day and the sun times. Runs 5 times per second (see
// panel.js).
export function showWorldTab() {
  const now = getPageTime();
  const hour = getCurrentHour(now);
  const sunDate = getSunDate(now);
  const sunTimes = getPlaceSunTimes(now);
  const timeOfDay = getTimeOfDay(hour, sunTimes);

  // Only the seasons of the place have a button (see climate.js).
  seasonButtons.forEach((button) => {
    button.hidden = !placeHasSeason(button.dataset.season);
    showSceneDots(button);
  });
  // The same for the weather: a weather that never happens at the place has no button.
  weatherButtons.forEach((button) => {
    button.hidden = button.dataset.weather !== "" && !isWeatherPossible(button.dataset.weather);
  });

  statusLabel.textContent = `${formatDate(toShownTime(now))} ${formatHour(hour)}, ${getSeasonAndScene(now)}, ${timeOfDay}`;
  sunTimesLabel.textContent = getSunTimesText(sunTimes);

  jumpButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.jump === timeOfDay));
  });
  // The page time moves away from now on its own, for example after a pause, so this check runs here.
  nowButton.setAttribute("aria-pressed", String(isShowingNow()));

  if (!isDraggingSlider) {
    hourSlider.value = getMinuteOfDay(hour);
  }
  // A screen reader reads the hour as a time, like "13:30", not as "13.5".
  hourSlider.setAttribute("aria-valuetext", formatHour(hour));
  const colorsKey = `${sunDate.toDateString()} ${place.latitude} ${place.longitude}`;
  if (colorsKey !== sliderColorsKey) {
    colorHourSlider(sunTimes);
    sliderColorsKey = colorsKey;
  }
}

// Makes the buttons and the hour slider of the World tab work.
export function startWorldTab() {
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
  viewButtons.forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });

  jumpButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const sunTimes = getPlaceSunTimes(getPageTime());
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

  hourSlider.addEventListener("pointerdown", () => {
    isDraggingSlider = true;
  });
  // On the page, not on the slider: the mouse or the finger can leave the slider before the drag ends.
  for (const eventName of ["pointerup", "pointercancel"]) {
    window.addEventListener(eventName, () => {
      isDraggingSlider = false;
    });
  }
  hourSlider.addEventListener("input", () => jumpToHour(Number(hourSlider.value) / 60));
}

followTestSeason();
setInterval(followTestSeason, 200);
