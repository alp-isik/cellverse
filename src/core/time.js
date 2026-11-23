// The time the page shows. The clock and the background both read it from here.
// Normally it is the real time. The demo panel can move it, pause it or speed it up.
// For testing, ?hour=23 in the address starts the page at 23:00 today.

import { getTestValue } from "./test-values.js";

const pageClock = {
  // The page time and the real time at the last change. The page time runs on from there.
  startPageTime: Date.now(),
  startRealTime: Date.now(),
  // 1 is normal speed. 60 makes one minute pass every second. 0 stops the clock.
  speed: 1,
};

export function getPageTime() {
  const realTimePassed = Date.now() - pageClock.startRealTime;
  return new Date(pageClock.startPageTime + realTimePassed * pageClock.speed);
}

// Moves the page time to a date. The clock keeps running from there at the same speed.
export function setPageTime(date) {
  pageClock.startPageTime = date.getTime();
  pageClock.startRealTime = Date.now();
}

export function setPageSpeed(speed) {
  // Start again from the current page time, so a new speed does not make the time jump.
  setPageTime(getPageTime());
  pageClock.speed = speed;
}

export function getPageSpeed() {
  return pageClock.speed;
}

// Goes back to the real time at normal speed.
export function resetPageTime() {
  setPageTime(new Date());
  pageClock.speed = 1;
}

// Returns the hour as a decimal number, for example 13.5 for 13:30.
// Seconds count too, so the sun moves smoothly when the demo speeds up the time.
export function getCurrentHour(now) {
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
}

// Returns a copy of date at a decimal hour of the same day, for example 13.5 for 13:30.
export function getDateAtHour(date, hour) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  return new Date(startOfDay.getTime() + hour * 60 * 60 * 1000);
}

function startAtTestHour() {
  const testHourText = getTestValue("hour");
  if (testHourText === null) {
    return;
  }

  const testHour = Number(testHourText);
  if (Number.isNaN(testHour)) {
    return;
  }
  setPageTime(getDateAtHour(new Date(), testHour));
}

startAtTestHour();
