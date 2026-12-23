// The time the page shows, and the world clock that all motion runs on. The clock and the background
// both read them from here. Normally they are the real time. The menu can move the time, pause
// it or speed it up, and the world clock follows the speed.
// For testing, ?hour=23 in the address starts the page at 23:00 today.

import { getTestValue } from "./test-values.js";

const pageClock = {
  // The page time and the real time at the last change. The page time runs on from there.
  startPageTime: Date.now(),
  startRealTime: Date.now(),
  // 1 is normal speed. 60 makes one minute pass every second. 0 stops the clock.
  speed: 1,
};
// The page time that the page opened with, or the one of ?hour= (see startAtTestHour).
let openedAtTime = pageClock.startPageTime;

export function getPageTime() {
  const realTimePassed = Date.now() - pageClock.startRealTime;
  return new Date(pageClock.startPageTime + realTimePassed * pageClock.speed);
}

// Moves the page time to a date. The clock keeps running from there at the same speed.
export function setPageTime(date) {
  pageClock.startPageTime = date.getTime();
  pageClock.startRealTime = Date.now();
}

// True once something moved, paused or sped up the time that the page opened with.
export function isTimeMoved() {
  return pageClock.startPageTime !== openedAtTime;
}

// The world clock, in seconds: everything that moves (people, animals, boats, rain, waves, clouds)
// runs on it. It follows the day speed, so Pause stops the world and a fast day moves it faster.
// It starts at the real seconds (performance.now), so at normal speed it is the same clock.
const worldClock = {
  // The world seconds and the real seconds at the last speed change. The world runs on from there.
  startWorldSeconds: performance.now() / 1000,
  startRealSeconds: performance.now() / 1000,
  speed: 1,
};

export function getWorldSeconds() {
  const realSecondsPassed = performance.now() / 1000 - worldClock.startRealSeconds;
  return worldClock.startWorldSeconds + realSecondsPassed * worldClock.speed;
}

// How much faster the world moves at a day speed. It follows the day speed only up to 16 times: at
// 1 hour per second, a boat at that speed would cross the screen about 50 times a second, a flicker.
function getMotionSpeed(daySpeed) {
  if (daySpeed <= 1) {
    return daySpeed;
  }
  if (daySpeed <= 60) {
    return 4;
  }
  if (daySpeed <= 600) {
    return 8;
  }
  return 16;
}

export function setPageSpeed(speed) {
  // Start again from the current page time and world seconds, so a new speed does not make them jump.
  setPageTime(getPageTime());
  pageClock.speed = speed;
  worldClock.startWorldSeconds = getWorldSeconds();
  worldClock.startRealSeconds = performance.now() / 1000;
  worldClock.speed = getMotionSpeed(speed);
}

export function getPageSpeed() {
  return pageClock.speed;
}

export function resetPageTime() {
  setPageSpeed(1);
  setPageTime(new Date());
}

// The time zone the page shows, like "Australia/Sydney", or null for the computer's own time zone.
// A searched city sets it (see city-search.js), so the clock shows the city's local time.
let shownTimeZone = null;
// One formatter for each time zone. Making a formatter is slow, so it is made once.
const offsetFormatters = new Map();
const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

// The time zone, or null for a missing one and for one the browser does not know.
function getKnownTimeZone(timeZone) {
  if (typeof timeZone !== "string") {
    return null;
  }
  try {
    // The browser throws a RangeError for a time zone it does not know.
    new Intl.DateTimeFormat("en-US", { timeZone: timeZone });
    return timeZone;
  } catch {
    return null;
  }
}

// Sets the shown time zone. A missing time zone, or one the browser does not know, falls back to the
// computer's own, so the clock keeps running. The hour of now stays the hour of now, also on the date of a picked season: that
// date can have summer time at one of the 2 places only.
export function setShownTimeZone(timeZone) {
  const wasHourOfNow = isHourOfNow();
  shownTimeZone = getKnownTimeZone(timeZone);
  if (wasHourOfNow && !isHourOfNow()) {
    jumpToHour(getCurrentHour(new Date()));
  }
}

// The same for a time zone that is known only some time after the page opened. ?hour= is an hour there. A date and an hour that
// the visitor picked in the meantime stay as they are on the clock.
export function setLateTimeZone(timeZone) {
  const wasMoved = isTimeMoved();
  const wasHourOfNow = isHourOfNow();
  const hour = getCurrentHour(getPageTime());
  const shown = toShownTime(getPageTime());
  setShownTimeZone(timeZone);
  if (!wasMoved) {
    startAtTestHour();
  } else if (!wasHourOfNow) {
    setPageTime(getShownDate(shown.getFullYear(), shown.getMonth(), shown.getDate(), hour));
  }
}

// How many minutes the shown time zone is ahead of UTC at a date. It follows summer time too.
// The browser gives the offset as text, like "GMT+11:00", "GMT-03:30" or "GMT".
export function getShownUtcOffsetMinutes(date) {
  if (shownTimeZone === null) {
    return -date.getTimezoneOffset();
  }
  if (!offsetFormatters.has(shownTimeZone)) {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: shownTimeZone,
      timeZoneName: "longOffset",
    });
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
  // Counted in UTC, so the hour that the computer's own clock skips in spring is there for other places.
  const shownMs = now.getTime() + getShownUtcOffsetMinutes(now) * MS_PER_MINUTE;
  return Math.floor((shownMs - Math.floor(shownMs / MS_PER_DAY) * MS_PER_DAY) / 1000) / 3600;
}

// An hour counts in whole seconds, so the page time can be a bit off after a jump.
const NOW_MS = 1500;

// True when the clock shows the hour of this moment at normal speed, also on another date. It compares what the clock says: with
// summer time, the same hour on another date is not a whole number of days away.
export function isHourOfNow() {
  const awayHours = Math.abs(getCurrentHour(getPageTime()) - getCurrentHour(new Date()));
  return getPageSpeed() === 1 && Math.min(awayHours, 24 - awayHours) * MS_PER_HOUR <= NOW_MS;
}

// True when the page shows the real date and time.
export function isRealTime() {
  return getPageSpeed() === 1 && Math.abs(getPageTime().getTime() - Date.now()) <= NOW_MS;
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
  return fromShownWallClock(shownAtHourMs, offsetMinutes);
}

// Returns a new date some hours later on the clock of the shown time zone, or earlier when hours is
// below 0. It goes on past midnight: 23:30 and 1 hour is 00:30 of the next day, and 00:15 less 1 hour
// is 23:15 of the day before. It counts in whole milliseconds, so a step of 1 minute never ends at
// 59.999 seconds.
export function addShownHours(date, hours) {
  const offsetMinutes = getShownUtcOffsetMinutes(date);
  const shownMs = date.getTime() + offsetMinutes * MS_PER_MINUTE + Math.round(hours * MS_PER_HOUR);
  return fromShownWallClock(shownMs, offsetMinutes);
}

// Moves the page time to an hour of the page's current day.
// An hour below 0 or above 24 moves into the day before or after.
export function jumpToHour(hour) {
  setPageTime(getDateAtHour(getPageTime(), hour));
}

// Moves the page time some hours on, or back when hours is below 0. Past midnight it goes on into the
// next day or the day before, so the date, the season and the sky follow.
export function moveHours(hours) {
  setPageTime(addShownHours(getPageTime(), hours));
}

// Returns a new date at a decimal hour of a day in the shown time zone. The month counts from 0
// (January), as in Date.
export function getShownDate(year, month, day, hour) {
  const shownMs = Date.UTC(year, month, day) + hour * 60 * MS_PER_MINUTE;
  return fromShownWallClock(shownMs, getShownUtcOffsetMinutes(new Date(shownMs)));
}

// Returns the date at a wall clock time of the shown time zone, written as a UTC time. On the day the
// clocks change, the offset at that time can differ from the first guess. So the first guess uses
// guessOffsetMinutes, and the answer the offset at the guess. In spring the clock skips an hour. A time in it is not there, and
// the guess stands past it, seen from the side of guessOffsetMinutes.
function fromShownWallClock(shownMs, guessOffsetMinutes) {
  const guess = new Date(shownMs - guessOffsetMinutes * MS_PER_MINUTE);
  const offsetMinutes = getShownUtcOffsetMinutes(guess);
  const date = new Date(shownMs - offsetMinutes * MS_PER_MINUTE);
  const isSkipped = getShownUtcOffsetMinutes(date) !== offsetMinutes;
  return isSkipped ? guess : date;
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

// Runs once the time zone of the start place is known (see frame-loop.js): the hour of ?hour= is an hour there.
export function startAtTestHour() {
  const testHour = getTestHour();
  if (testHour === null) {
    return;
  }
  setPageTime(getDateAtHour(new Date(), testHour));
  openedAtTime = pageClock.startPageTime;
}
