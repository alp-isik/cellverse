// The time in the menu: the date, the line of the day (see hour-slider.js), Now, Dawn, Day, Dusk and Night, and behind More the
// speed of the day. They move, pause and speed up the page time (see core/time.js), so the clock and the picture both follow.

import {
  getCurrentHour,
  getDateAtHour,
  getPageSpeed,
  getPageTime,
  jumpToHour,
  resetPageTime,
  setPageSpeed,
  toShownTime,
} from "../../core/time.js";
import { turnToPlace } from "../../world/globe/globe.js";
import { getPlaceSunTimes, getTestSeason, getTimeOfDay, wrapHour } from "../../world/sky/sun.js";
import { formatHour, showHourSlider, startHourSlider } from "./hour-slider.js";

const dateText = document.getElementById("menu-date");
const sunTimesText = document.getElementById("menu-sun-times");
const jumpButtons = document.querySelectorAll("[data-jump]");
const speedButtons = document.querySelectorAll("[data-speed]");

const MS_PER_HOUR = 3600 * 1000;
// An hour counts in whole seconds, so the page time can be a bit off after a jump.
const NOW_MS = 1500;

// The speed to go back to after a pause.
let speedBeforePause = 1;

// On a day with no sunrise or no sunset near the poles, each button jumps this many hours from midday: Day to the highest sun
// or the lightest hour, Night to midnight.
const POLAR_JUMP_HOURS_FROM_NOON = { dawn: -6, day: 0, dusk: 6, night: 12 };

// The hour each button jumps to, from the day's real sunrise and sunset: Dawn to sunrise, Day to midday, Dusk to a quarter hour
// before sunset, Night to 01:00. It stays on the same date when the sunset is after midnight.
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
  showSpeed();
}

export function togglePause() {
  setSpeed(getPageSpeed() === 0 ? speedBeforePause : 0);
}

// The real time, at normal speed.
export function goToRealTime() {
  resetPageTime();
  setSpeed(1);
}

// Now: the hour of this moment. A picked season keeps its date.
function jumpToNow() {
  if (getTestSeason() === null) {
    goToRealTime();
    return;
  }
  setSpeed(1);
  jumpToHour(getCurrentHour(new Date()));
}

// True when the clock shows the hour of this moment at normal speed, also on another date. It compares what the clock says: with
// summer time, the same hour on another date is not a whole number of days away.
function isHourOfNow() {
  const awayHours = Math.abs(getCurrentHour(getPageTime()) - getCurrentHour(new Date()));
  return getPageSpeed() === 1 && Math.min(awayHours, 24 - awayHours) * MS_PER_HOUR <= NOW_MS;
}

// True when the page shows the real date and time.
export function isRealTime() {
  return getPageSpeed() === 1 && Math.abs(getPageTime().getTime() - Date.now()) <= NOW_MS;
}

function showSpeed() {
  speedButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.speed) === getPageSpeed()));
  });
}

// The sun times for a screen reader, like "sunrise 08:12, sunset 16:02". Near the poles, some days have none.
function getSunTimesText(sunTimes) {
  if (sunTimes.polar === "night") {
    return "polar night: the sun does not rise today";
  }
  if (sunTimes.polar === "day") {
    return "midnight sun: the sun does not set today";
  }
  return `sunrise ${formatHour(sunTimes.sunrise)}, sunset ${formatHour(sunTimes.sunset)}`;
}

// The sun times of the day that shows, on the clock of its midday. Before a clock change in the night, the clock of the moment is
// another one than the clock at sunrise.
function getSunTimesOfDay(now) {
  return getPlaceSunTimes(getDateAtHour(now, 12));
}

// Runs 5 times a second while the menu is open (see menu.js).
export function showTimeRow() {
  const now = getPageTime();
  const hour = getCurrentHour(now);
  const sunTimes = getSunTimesOfDay(now);
  const picked = isHourOfNow() ? "now" : getTimeOfDay(hour, getPlaceSunTimes(now));
  dateText.textContent = toShownTime(now).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
  });
  sunTimesText.textContent = getSunTimesText(sunTimes);
  jumpButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.jump === picked));
  });
  showHourSlider(hour, sunTimes);
  showSpeed();
}

export function startTimeRow() {
  jumpButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const { jump } = button.dataset;
      if (jump === "now") {
        jumpToNow();
      } else {
        jumpToHour(getJumpHour(jump, getSunTimesOfDay(getPageTime())));
      }
      turnToPlace();
      showTimeRow();
    });
  });
  speedButtons.forEach((button) => {
    button.addEventListener("click", () => setSpeed(Number(button.dataset.speed)));
  });
  startHourSlider();
}
