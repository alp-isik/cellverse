// How the page writes the time of day, the temperature and the wind speed: in the style of the
// visitor's own browser language (navigator.language), not of the shown place. A visitor from the US
// gets 3:45 PM, °F and mph, and a visitor from Norway 15:45, °C and km/h.
// The time format pick in the i tab of the panel (Auto, 24 h, 12 h) can force 12 or 24 hours. The
// browser remembers the pick. The units always follow the language.

import { readSavedJson, saveJson } from "../core/storage.js";

// The regions that give the temperature in °F: the US with its territories, the states that use the
// US weather service (Palau, Micronesia, the Marshall Islands), and the Cayman Islands.
const FAHRENHEIT_REGIONS = new Set([
  "US",
  "PR",
  "GU",
  "VI",
  "AS",
  "MP",
  "UM",
  "PW",
  "FM",
  "MH",
  "KY",
]);

// The regions that give speeds in mph: the UK, and the US with its territories.
const MPH_REGIONS = new Set(["GB", "US", "PR", "GU", "VI", "AS", "MP", "UM"]);

const KILOMETERS_PER_MILE = 1.609344;

// The style of a language, like "en-US": 12 or 24 hours, and the units. A language with no region
// gets its likely one: "en" gives the US, "nb" Norway. A tag the browser cannot read gets 24 hours,
// °C and km/h.
export function getStyleOfLanguage(language) {
  let hourCycle;
  let region;
  try {
    hourCycle = new Intl.DateTimeFormat(language, { hour: "numeric" }).resolvedOptions().hourCycle;
    region = new Intl.Locale(language).maximize().region;
  } catch {
    return { uses12Hours: false, usesFahrenheit: false, usesMph: false };
  }
  return {
    uses12Hours: hourCycle === "h11" || hourCycle === "h12",
    usesFahrenheit: FAHRENHEIT_REGIONS.has(region),
    usesMph: MPH_REGIONS.has(region),
  };
}

// The picks of the time format: "auto" follows the browser language, "24h" and "12h" force one.
export const TIME_FORMATS = ["auto", "24h", "12h"];
// The key for the time format in the browser's storage (localStorage).
export const TIME_FORMAT_KEY = "pixel-window-time-format";

function isTimeFormat(value) {
  if (TIME_FORMATS.includes(value)) {
    return true;
  }
  return false;
}

// The style of a language with a time format pick on top: 24h and 12h change only the hours, not
// the units.
export function applyTimeFormat(style, timeFormat) {
  if (timeFormat === "24h") {
    return { ...style, uses12Hours: false };
  }
  if (timeFormat === "12h") {
    return { ...style, uses12Hours: true };
  }
  return style;
}

// The saved time format, or "auto" when there is none or it is not one of TIME_FORMATS.
export function readSavedTimeFormat() {
  return readSavedJson(TIME_FORMAT_KEY, isTimeFormat) ?? "auto";
}

// Worked out once: the page calls the format functions many times a second.
const LANGUAGE_STYLE = getStyleOfLanguage(navigator.language);
let timeFormat = readSavedTimeFormat();
let visitorStyle = applyTimeFormat(LANGUAGE_STYLE, timeFormat);

export function getTimeFormat() {
  return timeFormat;
}

// The pick in the i tab. Every text that writes a time reads the new style at its next update.
export function setTimeFormat(newTimeFormat) {
  if (!isTimeFormat(newTimeFormat)) {
    return;
  }
  timeFormat = newTimeFormat;
  visitorStyle = applyTimeFormat(LANGUAGE_STYLE, timeFormat);
  saveJson(TIME_FORMAT_KEY, timeFormat);
}

function twoDigits(value) {
  return String(value).padStart(2, "0");
}

// The time of day, like "15:45" or "3:45 PM". hours is 0 to 23. With seconds: "15:45:12" or
// "3:45:12 PM".
export function formatTimeOfDay(hours, minutes, seconds, style = visitorStyle) {
  const secondsPart = seconds === undefined ? "" : ":" + twoDigits(seconds);
  if (!style.uses12Hours) {
    return `${twoDigits(hours)}:${twoDigits(minutes)}${secondsPart}`;
  }
  const amOrPm = hours < 12 ? "AM" : "PM";
  // Midnight is 12 AM and noon is 12 PM.
  const hoursOnDial = hours % 12 === 0 ? 12 : hours % 12;
  return `${hoursOnDial}:${twoDigits(minutes)}${secondsPart} ${amOrPm}`;
}

// A whole hour under the hour slider, 0 to 24: "06" and "24", or "6 AM" and "12 AM".
export function formatHourMark(hours, style = visitorStyle) {
  if (!style.uses12Hours) {
    return twoDigits(hours);
  }
  const amOrPm = hours % 24 < 12 ? "AM" : "PM";
  const hoursOnDial = hours % 12 === 0 ? 12 : hours % 12;
  return `${hoursOnDial} ${amOrPm}`;
}

// The temperature, rounded, like "3°C" or "37°F".
export function formatTemperature(celsius, style = visitorStyle) {
  if (style.usesFahrenheit) {
    return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(celsius)}°C`;
}

// The wind speed, rounded, like "4 km/h" or "2 mph".
export function formatWindSpeed(kilometersPerHour, style = visitorStyle) {
  if (style.usesMph) {
    return `${Math.round(kilometersPerHour / KILOMETERS_PER_MILE)} mph`;
  }
  return `${Math.round(kilometersPerHour)} km/h`;
}
