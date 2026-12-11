// The rows that the Globe and Scene tabs of the panel share (see panel.js). They move, pause and speed
// up the page time (see time.js), so the clock and the background both follow it, and they switch the
// season with ?season= in the address. The Tour row is in tour-row.js and the Sky row in sky-row.js.
// The globe hides the seasons, the tour and the sky (.scene-only in styles.css). The status line of
// the panel shows the date, the season and the sun times. With ?season= in the address, the page date
// moves to a day of that season, also without the panel.

import { setTestValue } from "../../core/test-values.js";
import {
  addShownHours,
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
import { turnToPlace } from "../../background/globe/globe.js";
import { SCENES, getScenesOfSeason } from "../../background/world/scenes.js";
import { getSceneInView, getSeasonInView, isTourMode } from "../../background/world/camera.js";
import { formatHourMark, formatTimeOfDay } from "../visitor-format.js";
import { showSkyRow, startSkyRow } from "./sky-row.js";
import { showTourButtons } from "./tour-row.js";

// The 2 parts of the status line (see index.html).
const dateTimeLabel = document.getElementById("panel-date-time");
const seasonTimeLabel = document.getElementById("panel-season-time");
const sunTimesLabel = document.getElementById("panel-sun-times");
const seasonButtons = document.querySelectorAll("[data-season]");
const jumpButtons = document.querySelectorAll("[data-jump]");
const speedButtons = document.querySelectorAll("[data-speed]");
const nowButton = document.getElementById("panel-now");
// The hour slider is a loop: past 23:59 it goes on at 00:00 of the next day, and back past 00:00 to
// the day before. The page handles its drag and its arrow keys (see startHourSlider), because the
// browser's own slider stops at the ends.
const hourSlider = document.getElementById("panel-hour");
// The slider and the hours under it. A press anywhere on it moves the time.
const hourTrack = document.querySelector(".panel-hour-track");
// The hours under the slider, like "06" or "6 AM".
const hourMarks = document.querySelectorAll(".panel-hour-marks [data-hour]");

// The key of each season button, for its title. The keys are in panel.js.
const SEASON_KEY_TITLES = { spring: "Key 1", summer: "Key 2", autumn: "Key 3", winter: "Key 4" };

// The last minute of the day on the slider (its max in index.html).
const LAST_SLIDER_MINUTE = 1439;
// The thumb of the slider: 0.5em wide with a border of 2 CSS pixels on each side (see
// #panel-hour::-webkit-slider-thumb in styles.css). Its middle runs from half its width after the
// start of the slider to half its width before the end.
const THUMB_WIDTH_EM = 0.5;
const THUMB_BORDER_PIXELS = 2;
// The keys on the slider, and the minutes each one moves the time. Home and End stay the browser's
// own: 00:00 and 23:59 of the same day.
const SLIDER_KEY_MINUTES = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 60,
  PageDown: -60,
};

// The speed to go back to after a pause.
let speedBeforePause = 1;
// The drag on the slider: the pointer, where it started on the screen, and the page time then. null
// when no drag runs.
let sliderDrag = null;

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

// Turns a decimal hour into a time of day in the visitor's own style or the time format pick (see
// visitor-format.js), for example 13.5 into "13:30" or "1:30 PM". A sunset after midnight, like 24.3
// near the midnight sun weeks, is "00:18" or "12:18 AM".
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

// Moves the page time some hours on, or back when hours is below 0. Past midnight it goes on into the
// next day or the day before, so the date, the season and the sky follow. The Left and Right keys of
// the panel and the keys and the drag of the slider all move the time this way.
export function moveHours(hours) {
  setPageTime(addShownHours(getPageTime(), hours));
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
  turnToPlace();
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
  speedButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.speed) === getPageSpeed()));
  });
  // Now and a season end the tour, so the Tour row changes too.
  showTourButtons();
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

// Puts the thumb of the slider on an hour. A screen reader reads the hour as a time, like "13:30",
// not as "13.5".
function showHourOnSlider(hour) {
  hourSlider.value = getMinuteOfDay(hour);
  hourSlider.setAttribute("aria-valuetext", formatHour(hour));
}

// The width of the thumb and the room its middle runs in, in CSS pixels.
function getSliderSizes() {
  const fontSize = parseFloat(getComputedStyle(hourSlider).fontSize);
  const thumbWidth = THUMB_WIDTH_EM * fontSize + 2 * THUMB_BORDER_PIXELS;
  const box = hourSlider.getBoundingClientRect();
  return { thumbWidth, thumbStart: box.left + thumbWidth / 2, thumbRoom: box.width - thumbWidth };
}

// A press on the slider or the hours under it. A press beside the thumb moves the thumb there, on the
// same day, like the browser's own slider. Then a drag moves the time as far as the pointer moves, so
// the thumb stays under the finger, and past an end it goes on at the other end.
function startSliderDrag(event) {
  if (!event.isPrimary || event.button !== 0) {
    return;
  }
  // Stops the text of the hours from being picked while the mouse drags.
  event.preventDefault();
  hourSlider.focus({ preventScroll: true });
  const sizes = getSliderSizes();
  const thumbMiddle = sizes.thumbStart + (hourSlider.value / LAST_SLIDER_MINUTE) * sizes.thumbRoom;
  if (Math.abs(event.clientX - thumbMiddle) > sizes.thumbWidth / 2) {
    const share = Math.min(Math.max((event.clientX - sizes.thumbStart) / sizes.thumbRoom, 0), 1);
    jumpToHour(Math.round(share * LAST_SLIDER_MINUTE) / 60);
  }
  hourTrack.setPointerCapture(event.pointerId);
  sliderDrag = { pointerId: event.pointerId, startX: event.clientX, startTime: getPageTime() };
  showHourOnSlider(getCurrentHour(getPageTime()));
}

function moveSliderDrag(event) {
  if (sliderDrag === null || event.pointerId !== sliderDrag.pointerId) {
    return;
  }
  const minutesMoved =
    ((event.clientX - sliderDrag.startX) / getSliderSizes().thumbRoom) * LAST_SLIDER_MINUTE;
  setPageTime(addShownHours(sliderDrag.startTime, minutesMoved / 60));
  showHourOnSlider(getCurrentHour(getPageTime()));
}

function endSliderDrag(event) {
  if (sliderDrag !== null && event.pointerId === sliderDrag.pointerId) {
    sliderDrag = null;
  }
}

// The arrow keys move 1 minute and Page Up and Page Down 1 hour, also past an end of the slider.
function handleSliderKey(event) {
  if (!Object.hasOwn(SLIDER_KEY_MINUTES, event.key) || event.ctrlKey || event.altKey) {
    return;
  }
  // The browser's own step would stop at the ends.
  event.preventDefault();
  moveHours(SLIDER_KEY_MINUTES[event.key] / 60);
  showHourOnSlider(getCurrentHour(getPageTime()));
}

// The drag, the keys, and a screen reader that sets the value (an input event).
function startHourSlider() {
  hourTrack.addEventListener("pointerdown", startSliderDrag);
  hourTrack.addEventListener("pointermove", moveSliderDrag);
  hourTrack.addEventListener("pointerup", endSliderDrag);
  hourTrack.addEventListener("pointercancel", endSliderDrag);
  hourSlider.addEventListener("keydown", handleSliderKey);
  hourSlider.addEventListener("input", () => jumpToHour(Number(hourSlider.value) / 60));
}

// The hours under the slider follow the time format pick. A mark is written again only when it changes.
function showHourMarks() {
  hourMarks.forEach((mark) => {
    const text = formatHourMark(Number(mark.dataset.hour));
    if (mark.textContent !== text) {
      mark.textContent = text;
    }
  });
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

// A picked season that the place does not have, like winter after a search for Istanbul, goes back to
// the real one. Runs 5 times per second (see panel.js).
export function dropSeasonThePlaceLacks() {
  const testSeason = getTestSeason();
  if (testSeason !== null && !placeHasSeason(testSeason)) {
    setTestValue("season", null);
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

  dateTimeLabel.textContent = `${formatDate(toShownTime(now))} ${formatHour(hour)},`;
  seasonTimeLabel.textContent = `${getSeasonAndScene(now)}, ${timeOfDay}`;
  sunTimesLabel.textContent = getSunTimesText(sunTimes);

  jumpButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.jump === timeOfDay));
  });
  // The page time moves away from now on its own, for example after a pause, so this check runs here.
  nowButton.setAttribute("aria-pressed", String(isShowingNow()));

  showHourOnSlider(hour);
  showHourMarks();
  const colorsKey = `${sunDate.toDateString()} ${place.latitude} ${place.longitude}`;
  if (colorsKey !== sliderColorsKey) {
    colorHourSlider(sunTimes);
    sliderColorsKey = colorsKey;
  }
  showSkyRow();
}

// Makes the buttons and the hour slider of the Globe and Scene tabs work.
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

  jumpButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const sunTimes = getPlaceSunTimes(getPageTime());
      jumpToHour(getJumpHour(button.dataset.jump, sunTimes));
      turnToPlace();
    });
  });

  speedButtons.forEach((button) => {
    button.addEventListener("click", () => setSpeed(Number(button.dataset.speed)));
  });

  nowButton.addEventListener("click", goToNow);

  startHourSlider();
  startSkyRow();
}

followTestSeason();
setInterval(followTestSeason, 200);
