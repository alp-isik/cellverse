// How the page writes the time of day, the temperature and the wind speed: in the style of the
// visitor, not of the shown place. A visitor from the US gets 3:45 PM, °F and mph, and a visitor
// from Norway 15:45, °C and km/h.
// The style comes from the country of the visitor's time zone, like "Europe/Oslo" for Norway (see
// zone-countries.js). A web page cannot read the region setting of the computer, and the browser
// language is often en-US also outside the US. A zone with no country, like "UTC", falls back to
// the browser language (navigator.language).
// The time format pick in the settings tab of the menu (Auto, 24 h, 12 h) can force 12 or 24
// hours. The browser remembers the pick. The units always follow Auto.

import { readSavedJson, saveJson } from "../core/storage.js";
import { ZONE_COUNTRIES } from "./zone-countries.js";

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

// The style for a language tag the browser cannot read: 24 hours, °C and km/h.
const METRIC_24_HOUR_STYLE = { uses12Hours: false, usesFahrenheit: false, usesMph: false };

// The style of a locale, like "en-US" or "und-NO": 12 or 24 hours, and the units. A locale with no
// region gets its likely one: "en" gives the US, "nb" Norway. "und-NO" (no language, in Norway)
// gets the likely language, Norwegian. Null for a tag the browser cannot read.
function readStyleOfLocale(locale) {
  let region;
  let hourCycle;
  try {
    const likelyLocale = new Intl.Locale(locale).maximize();
    region = likelyLocale.region;
    // Without the script: the browser reads "en-Latn-GB" as plain "en", with 12 hours.
    const languageAndRegion = likelyLocale.language + "-" + region;
    const timeFormat = new Intl.DateTimeFormat(languageAndRegion, { hour: "numeric" });
    hourCycle = timeFormat.resolvedOptions().hourCycle;
  } catch {
    return null;
  }
  return {
    uses12Hours: hourCycle === "h11" || hourCycle === "h12",
    usesFahrenheit: FAHRENHEIT_REGIONS.has(region),
    usesMph: MPH_REGIONS.has(region),
  };
}

// The style of a language, like "en-US". A tag the browser cannot read gets 24 hours, °C and km/h.
export function getStyleOfLanguage(language) {
  return readStyleOfLocale(language) ?? METRIC_24_HOUR_STYLE;
}

// The country of a time zone, like "NO" for "Europe/Oslo". Null for a zone with no country, like
// "UTC" or "Etc/GMT+1", and for a name that is not a time zone.
export function getCountryOfTimeZone(timeZone) {
  if (!Object.hasOwn(ZONE_COUNTRIES, timeZone)) {
    return null;
  }
  return ZONE_COUNTRIES[timeZone];
}

// The style of a visitor with a time zone, like "Europe/Oslo", and a browser language, like "en-US":
// the style of the country of the time zone, or of the language when the zone has no country.
export function getVisitorStyle(timeZone, language) {
  const country = getCountryOfTimeZone(timeZone);
  if (country !== null) {
    const style = readStyleOfLocale("und-" + country);
    if (style !== null) {
      return style;
    }
  }
  return getStyleOfLanguage(language);
}

// The picks of the time format: "auto" follows the visitor's style, "24h" and "12h" force one.
const TIME_FORMATS = ["auto", "24h", "12h"];
// The key for the time format in the browser's storage (localStorage).
export const TIME_FORMAT_KEY = "pixel-window-time-format";

function isTimeFormat(value) {
  if (TIME_FORMATS.includes(value)) {
    return true;
  }
  return false;
}

// A style with a time format pick on top: 24h and 12h change only the hours, not the units.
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

// Worked out once: the page calls the format functions many times a second. The time zone is the
// visitor's own, not the shown one of a searched city (see time.js).
const AUTO_STYLE = getVisitorStyle(
  Intl.DateTimeFormat().resolvedOptions().timeZone,
  navigator.language,
);
let timeFormat = readSavedTimeFormat();
let visitorStyle = applyTimeFormat(AUTO_STYLE, timeFormat);

export function getTimeFormat() {
  return timeFormat;
}

// The pick in the settings tab. Every text that writes a time reads the new style at its next
// update.
export function setTimeFormat(newTimeFormat) {
  if (!isTimeFormat(newTimeFormat)) {
    return;
  }
  timeFormat = newTimeFormat;
  visitorStyle = applyTimeFormat(AUTO_STYLE, timeFormat);
  saveJson(TIME_FORMAT_KEY, timeFormat);
}

function twoDigits(value) {
  return String(value).padStart(2, "0");
}

// An hour of 0 to 24 on a 12-hour dial: midnight is 12 AM and noon is 12 PM.
function toTwelveHours(hours) {
  return {
    hour: hours % 12 === 0 ? 12 : hours % 12,
    amOrPm: hours % 24 < 12 ? "AM" : "PM",
  };
}

// The time of day, like "15:45" or "3:45 PM". hours is 0 to 23. With seconds: "15:45:12" or
// "3:45:12 PM".
export function formatTimeOfDay(hours, minutes, seconds, style = visitorStyle) {
  const secondsPart = seconds === undefined ? "" : ":" + twoDigits(seconds);
  if (!style.uses12Hours) {
    return `${twoDigits(hours)}:${twoDigits(minutes)}${secondsPart}`;
  }
  const { hour, amOrPm } = toTwelveHours(hours);
  return `${hour}:${twoDigits(minutes)}${secondsPart} ${amOrPm}`;
}

// The time in its parts, for the title: { hours: "15" or "3", minutes, seconds, period: "", "AM" or "PM" }.
export function getTimeParts(hours, minutes, seconds, style = visitorStyle) {
  const [time, period = ""] = formatTimeOfDay(hours, minutes, seconds, style).split(" ");
  const [shownHours, shownMinutes, shownSeconds] = time.split(":");
  return { hours: shownHours, minutes: shownMinutes, seconds: shownSeconds, period };
}

// A whole hour under the hour slider, 0 to 24: "06" and "24", or "6 AM" and "12 AM".
export function formatHourMark(hours, style = visitorStyle) {
  if (!style.uses12Hours) {
    return twoDigits(hours);
  }
  const { hour, amOrPm } = toTwelveHours(hours);
  return `${hour} ${amOrPm}`;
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
