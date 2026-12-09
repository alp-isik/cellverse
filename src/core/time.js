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

export function resetPageTime() {
  setPageTime(new Date());
  pageClock.speed = 1;
}

// The time zone the page shows, like "Australia/Sydney", or null for the computer's own time zone.
// A searched city sets it (see city-search.js), so the clock shows the city's local time.
let shownTimeZone = null;
// One formatter for each time zone. Making a formatter is slow, so it is made once.
const offsetFormatters = new Map();
const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * MS_PER_MINUTE;

// Sets the shown time zone. A missing time zone, or one the browser does not know, falls back to the
// computer's own, so the clock keeps running.
export function setShownTimeZone(timeZone) {
  shownTimeZone = null;
  if (typeof timeZone !== "string") {
    return;
  }
  try {
    // The browser throws a RangeError for a time zone it does not know.
    new Intl.DateTimeFormat("en-US", { timeZone: timeZone });
    shownTimeZone = timeZone;
  } catch {
    // The computer's own time zone stays.
  }
}

// How many minutes the shown time zone is ahead of UTC at a date. It follows summer time too.
// The browser gives the offset as text, like "GMT+11:00", "GMT-03:30" or "GMT".
export function getShownUtcOffsetMinutes(date) {
  if (shownTimeZone === null) {
    return -date.getTimezoneOffset();
  }
  if (!offsetFormatters.has(shownTimeZone)) {
    const formatter = new Intl.DateTimeFormat("en-US", { timeZone: shownTimeZone, timeZoneName: "longOffset" });
    offsetFormatters.set(shownTimeZone, formatter);
  }
  const parts = offsetFormatters.get(shownTimeZone).formatToParts(date);
  const offsetText = parts.find((part) => part.type === "timeZoneName").value;
  const match = offsetText.match(/GMT([+-])(\d\d):(\d\d)/);
  if (match === null) {
    return 0;
  }
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  if (match[1] === "-") {
    return -minutes;
  }
  return minutes;
}

// A copy of date, moved so that getHours(), getMonth() and the other getters give the wall clock of
// the shown time zone. Without a shown time zone, it is the date itself.
export function toShownTime(date) {
  if (shownTimeZone === null) {
    return date;
  }
  // The wall clock of the shown time zone, written as a UTC time. It is built again as a local time,
  // so a clock change of the computer's own time zone in between does not move the hour. Only in the
  // hour the computer's clock skips can the getters be an hour ahead.
  const wall = new Date(date.getTime() + getShownUtcOffsetMinutes(date) * MS_PER_MINUTE);
  return new Date(
    wall.getUTCFullYear(),
    wall.getUTCMonth(),
    wall.getUTCDate(),
    wall.getUTCHours(),
    wall.getUTCMinutes(),
    wall.getUTCSeconds(),
    wall.getUTCMilliseconds(),
  );
}

// Returns the hour in the shown time zone as a decimal number, for example 13.5 for 13:30.
// Seconds count too, so the sun moves smoothly when the demo speeds up the time.
export function getCurrentHour(now) {
  const shown = toShownTime(now);
  return shown.getHours() + shown.getMinutes() / 60 + shown.getSeconds() / 3600;
}

// Returns a new date at a decimal hour of the same day in the shown time zone, for example 13.5 for
// 13:30. It counts in UTC with the offset of the shown time zone, so only that zone's clock changes
// count, not the computer's.
export function getDateAtHour(date, hour) {
  const offsetMinutes = getShownUtcOffsetMinutes(date);
  // The wall clock of the shown time zone, written as a UTC time.
  const shownMs = date.getTime() + offsetMinutes * MS_PER_MINUTE;
  const shownMidnightMs = Math.floor(shownMs / MS_PER_DAY) * MS_PER_DAY;
  const shownAtHourMs = shownMidnightMs + hour * 60 * MS_PER_MINUTE;
  // On the day the clocks change, the offset at that hour can differ from the offset of date. So the
  // first guess uses the offset of date, and the answer the offset at the guess.
  const guess = new Date(shownAtHourMs - offsetMinutes * MS_PER_MINUTE);
  return new Date(shownAtHourMs - getShownUtcOffsetMinutes(guess) * MS_PER_MINUTE);
}

// The hour from ?hour= in the address, or null when there is none. An hour that is not a number, or
// not an hour of the day (from 0 up to 24), is left out too.
export function getTestHour() {
  const testHourText = getTestValue("hour");
  // Number("") is 0, so an empty ?hour= would mean midnight.
  if (testHourText === null || testHourText.trim() === "") {
    return null;
  }
  const testHour = Number(testHourText);
  if (Number.isNaN(testHour) || testHour < 0 || testHour >= 24) {
    return null;
  }
  return testHour;
}

function startAtTestHour() {
  const testHour = getTestHour();
  if (testHour === null) {
    return;
  }
  setPageTime(getDateAtHour(new Date(), testHour));
}

startAtTestHour();
