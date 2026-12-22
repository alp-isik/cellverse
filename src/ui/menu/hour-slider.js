// The hour slider of the Globe and Scene tabs (see world-tab.js): it lies over the picture of the day line (see
// day-line.js). It is a loop: past 23:59 it goes on at 00:00 of the next day, and back past 00:00 to the day before. The
// browser's own slider stops at the ends, so this file handles the drag and the arrow keys.

import {
  addShownHours,
  getCurrentHour,
  getPageTime,
  jumpToHour,
  moveHours,
  setPageTime,
} from "../../core/time.js";
import { formatHourMark, formatTimeOfDay } from "../visitor-format.js";
import { isSunUp, wrapHour } from "../../world/sky/sun.js";
import { LINE_EDGE, showDayLine } from "./day-line.js";

const hourSlider = document.getElementById("menu-hour");
// The slider and its picture. A press anywhere on it moves the time.
const hourTrack = document.getElementById("day-line");

// The last minute of the day on the slider (its max in index.html).
const LAST_SLIDER_MINUTE = 1439;
// The sun or the moon on the line is this wide, in CSS pixels, with some room for a finger.
const THUMB_WIDTH = 28;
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

// Puts the thumb of the slider on an hour. A screen reader reads the hour as a time, like "13:30",
// not as "13.5".
function showHourOnSlider(hour) {
  hourSlider.value = getMinuteOfDay(hour);
  hourSlider.setAttribute("aria-valuetext", formatHour(hour));
}

// Where the line of the day starts, and how long it is, in CSS pixels.
function getLine() {
  const box = hourTrack.getBoundingClientRect();
  return { start: box.left + LINE_EDGE, length: box.width - 2 * LINE_EDGE };
}

// A press on the line of the day. A press beside the sun or the moon moves it there, on the same day, like the
// browser's own slider. Then a drag moves the time as far as the pointer moves, so
// the sun stays under the finger, and past an end it goes on at the other end.
function startSliderDrag(event) {
  if (!event.isPrimary || event.button !== 0) {
    return;
  }
  // Stops the text of the hours from being picked while the mouse drags.
  event.preventDefault();
  hourSlider.focus({ preventScroll: true });
  const line = getLine();
  const thumbMiddle = line.start + (hourSlider.value / LAST_SLIDER_MINUTE) * line.length;
  if (Math.abs(event.clientX - thumbMiddle) > THUMB_WIDTH / 2) {
    const share = Math.min(Math.max((event.clientX - line.start) / line.length, 0), 1);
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
    ((event.clientX - sliderDrag.startX) / getLine().length) * LAST_SLIDER_MINUTE;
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

// Shows the hour on the slider and its picture.
export function showHourSlider(hour, sunTimes) {
  showHourOnSlider(hour);
  showDayLine(hour, sunTimes, isSunUp(hour, sunTimes), { formatHour, formatMark: formatHourMark });
}
