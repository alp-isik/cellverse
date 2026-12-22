// The hour slider of the Globe and Scene tabs (see world-tab.js), with the hours under it. It is a loop:
// past 23:59 it goes on at 00:00 of the next day, and back past 00:00 to the day before. The browser's
// own slider stops at the ends, so this file handles the drag and the arrow keys.

import {
  addShownHours,
  getCurrentHour,
  getPageTime,
  jumpToHour,
  moveHours,
  setPageTime,
} from "../../core/time.js";
import { place } from "../../place/place.js";
import { formatHourMark, formatTimeOfDay } from "../visitor-format.js";
import { getSkyColors } from "../../world/sky/sky-colors.js";
import { wrapHour } from "../../world/sky/sun.js";

const hourSlider = document.getElementById("panel-hour");
// The slider and the hours under it. A press anywhere on it moves the time.
const hourTrack = document.querySelector(".panel-hour-track");
// The hours under the slider, like "06" or "6 AM".
const hourMarks = document.querySelectorAll(".panel-hour-marks [data-hour]");

// The last minute of the day on the slider (its max in index.html).
const LAST_SLIDER_MINUTE = 1439;
// The thumb of the slider: 0.5em wide with a border of 2 CSS pixels on each side (see
// #panel-hour::-webkit-slider-thumb in panel-rows.css). Its middle runs from half its width after the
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

// The drag on the slider: the pointer, where it started on the screen, and the page time then. null
// when no drag runs.
let sliderDrag = null;

// The day and place the slider colors are for. The colors change only when one of them changes.
let sliderColorsKey = "";

// The minute of the day of a decimal hour, 0 to 1439. It rounds to whole milliseconds first, because
// wrapHour leaves a tiny error: 1.65 comes out as 1.6499999999999986, and would floor to 01:38.
function getMinuteOfDay(hour) {
  const milliseconds = Math.round(wrapHour(hour) * 3600000);
  return Math.floor(milliseconds / 60000) % 1440;
}

// Turns a decimal hour into a time of day in the visitor's own style or the time format pick (see
// visitor-format.js), for example 13.5 into "13:30" or "1:30 PM". A sunset after midnight, like 24.3
// near the midnight sun weeks, is "00:18" or "12:18 AM".
export function formatHour(hour) {
  const totalMinutes = getMinuteOfDay(hour);
  return formatTimeOfDay(Math.floor(totalMinutes / 60), totalMinutes % 60);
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
export function startHourSlider() {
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

// Shows the hour on the slider. sunDate is the day the sun follows, for the colors of its sky.
export function showHourSlider(hour, sunTimes, sunDate) {
  showHourOnSlider(hour);
  showHourMarks();
  const colorsKey = `${sunDate.toDateString()} ${place.latitude} ${place.longitude}`;
  if (colorsKey !== sliderColorsKey) {
    colorHourSlider(sunTimes);
    sliderColorsKey = colorsKey;
  }
}
