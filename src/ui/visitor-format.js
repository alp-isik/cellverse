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

// Worked out once: the page calls the format functions many times a second.
const VISITOR_STYLE = getStyleOfLanguage(navigator.language);

function twoDigits(value) {
  return String(value).padStart(2, "0");
}

// The time of day, like "15:45" or "3:45 PM". hours is 0 to 23. With seconds: "15:45:12" or
// "3:45:12 PM".
export function formatTimeOfDay(hours, minutes, seconds, style = VISITOR_STYLE) {
  const secondsPart = seconds === undefined ? "" : ":" + twoDigits(seconds);
  if (!style.uses12Hours) {
    return `${twoDigits(hours)}:${twoDigits(minutes)}${secondsPart}`;
  }
  const amOrPm = hours < 12 ? "AM" : "PM";
  // Midnight is 12 AM and noon is 12 PM.
  const hoursOnDial = hours % 12 === 0 ? 12 : hours % 12;
  return `${hoursOnDial}:${twoDigits(minutes)}${secondsPart} ${amOrPm}`;
}

// The temperature, rounded, like "3°C" or "37°F".
export function formatTemperature(celsius, style = VISITOR_STYLE) {
  if (style.usesFahrenheit) {
    return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(celsius)}°C`;
}

// The wind speed, rounded, like "4 km/h" or "2 mph".
export function formatWindSpeed(kilometersPerHour, style = VISITOR_STYLE) {
  if (style.usesMph) {
    return `${Math.round(kilometersPerHour / KILOMETERS_PER_MILE)} mph`;
  }
  return `${Math.round(kilometersPerHour)} km/h`;
}
