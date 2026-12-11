// How the page writes the time of day, the temperature and the wind speed: in the style of the
// visitor's own browser language (navigator.language), not of the shown place. A visitor from the US
// gets 3:45 PM, °F and mph, and a visitor from Norway 15:45, °C and km/h.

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

// The region of a language, like "US" for "en-US". A language with no region gets its likely one:
// "en" gives "US", "nb" gives "NO".
function getRegion(language) {
  return new Intl.Locale(language).maximize().region;
}

// True when the language writes the time with AM and PM, like "en-US".
export function uses12HourClock(language = navigator.language) {
  const hourCycle = new Intl.DateTimeFormat(language, { hour: "numeric" }).resolvedOptions()
    .hourCycle;
  if (hourCycle === "h11" || hourCycle === "h12") {
    return true;
  }
  return false;
}

function twoDigits(value) {
  return String(value).padStart(2, "0");
}

// The time of day, like "15:45" or "3:45 PM". hours is 0 to 23. With seconds: "15:45:12" or
// "3:45:12 PM".
export function formatTimeOfDay(hours, minutes, seconds, language = navigator.language) {
  const secondsPart = seconds === undefined ? "" : ":" + twoDigits(seconds);
  if (!uses12HourClock(language)) {
    return `${twoDigits(hours)}:${twoDigits(minutes)}${secondsPart}`;
  }
  const amOrPm = hours < 12 ? "AM" : "PM";
  // Midnight is 12 AM and noon is 12 PM.
  const hoursOnDial = hours % 12 === 0 ? 12 : hours % 12;
  return `${hoursOnDial}:${twoDigits(minutes)}${secondsPart} ${amOrPm}`;
}

// The temperature, rounded, like "3°C" or "37°F".
export function formatTemperature(celsius, language = navigator.language) {
  if (FAHRENHEIT_REGIONS.has(getRegion(language))) {
    return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(celsius)}°C`;
}

// The wind speed, rounded, like "4 km/h" or "2 mph".
export function formatWindSpeed(kilometersPerHour, language = navigator.language) {
  if (MPH_REGIONS.has(getRegion(language))) {
    return `${Math.round(kilometersPerHour / KILOMETERS_PER_MILE)} mph`;
  }
  return `${Math.round(kilometersPerHour)} km/h`;
}
