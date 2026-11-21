// Works out when the sun rises and sets, and where the sun or moon is in the sky.

// Oslo. If the browser shares the real location, it replaces these numbers.
const place = { latitude: 59.91, longitude: 10.75 };

// Used on days when the sun does not rise or does not set (near the poles).
const FALLBACK_SUN_TIMES = { sunrise: 6, sunset: 20, highestAngle: 45 };

// How high the sun or moon climbs above the horizon, in canvas pixels.
// SUN_ARC_HEIGHT is for a sun straight overhead. A lower sun climbs less.
const SUN_ARC_HEIGHT = 80;
const MIN_SUN_ARC_HEIGHT = 10;
const MOON_ARC_HEIGHT = 70;

// Dawn starts this many hours before sunrise. Dusk ends this many hours after sunset.
const TWILIGHT_HOURS = 0.5;
// Dawn and dusk last this many hours while the sun is up.
const GOLDEN_HOURS = 1.5;

// The answer to the location question is saved in the browser (localStorage), so the page asks only once.
// Chrome does not remember the answer for a page opened from a file, so without this it asks on every visit.
const SAVED_PLACE_KEY = "digitalClockPlace";

// Returns the saved answer: { latitude, longitude }, "declined", or null when there is none.
// localStorage can be blocked, for example in a private window. Then there is no saved answer.
function readSavedPlace() {
  try {
    const savedText = localStorage.getItem(SAVED_PLACE_KEY);
    if (savedText === null) {
      return null;
    }
    return JSON.parse(savedText);
  } catch {
    return null;
  }
}

function savePlace(answer) {
  try {
    localStorage.setItem(SAVED_PLACE_KEY, JSON.stringify(answer));
  } catch {
    // The answer is not saved, so the page asks again on the next visit.
  }
}

// Uses the saved answer if there is one. Otherwise the browser asks the user, one time.
// If the user says no, the clock keeps Oslo.
function askForRealLocation() {
  const savedPlace = readSavedPlace();
  if (savedPlace === "declined") {
    return;
  }
  if (savedPlace !== null) {
    place.latitude = savedPlace.latitude;
    place.longitude = savedPlace.longitude;
    return;
  }
  if (!navigator.geolocation) {
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      place.latitude = position.coords.latitude;
      place.longitude = position.coords.longitude;
      savePlace({ latitude: place.latitude, longitude: place.longitude });
      // The weather was for Oslo until now, so ask for the weather of the real place.
      refreshWeather();
    },
    (error) => {
      // Save only a real no. If the location just failed, the page tries again next time.
      if (error.code === error.PERMISSION_DENIED) {
        savePlace("declined");
      }
    }
  );
}

function getDayOfYear(date) {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((date - startOfYear) / millisecondsPerDay);
}

// Returns sunrise and sunset as local decimal hours, for example 8.5 for 08:30,
// and highestAngle: how high the sun gets at midday, in degrees above the horizon.
// This is the "sunrise equation". It is correct to within a few minutes.
function getSunTimes(date, latitude, longitude) {
  const dayOfYear = getDayOfYear(date);

  // How far north or south of the equator the sun is today, in degrees.
  const sunDeclination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));

  // The sun runs up to 16 minutes early or late during the year.
  const yearAngle = (2 * Math.PI * (dayOfYear - 81)) / 364;
  const equationOfTimeMinutes =
    9.87 * Math.sin(2 * yearAngle) - 7.53 * Math.cos(yearAngle) - 1.5 * Math.sin(yearAngle);

  // The sun counts as up when its top edge shows. -0.833 degrees covers that
  // and the way the air bends the light.
  const sunAngleAtSunrise = toRadians(-0.833);
  const latitudeAngle = toRadians(latitude);
  const declinationAngle = toRadians(sunDeclination);
  const cosHourAngle =
    (Math.sin(sunAngleAtSunrise) - Math.sin(latitudeAngle) * Math.sin(declinationAngle)) /
    (Math.cos(latitudeAngle) * Math.cos(declinationAngle));

  if (cosHourAngle < -1 || cosHourAngle > 1) {
    return FALLBACK_SUN_TIMES;
  }

  // Hours from sunrise to midday. The Earth turns 15 degrees each hour.
  const halfDayHours = (Math.acos(cosHourAngle) * 180) / Math.PI / 15;
  const timeZoneHours = -date.getTimezoneOffset() / 60;
  const solarNoon = 12 - longitude / 15 - equationOfTimeMinutes / 60 + timeZoneHours;

  return {
    sunrise: solarNoon - halfDayHours,
    sunset: solarNoon + halfDayHours,
    highestAngle: 90 - Math.abs(latitude - sunDeclination),
  };
}

function isSunUp(hour, sunTimes) {
  if (hour >= sunTimes.sunrise && hour < sunTimes.sunset) {
    return true;
  }
  return false;
}

// Returns "dawn", "day", "dusk" or "night".
function getTimeOfDay(hour, sunTimes) {
  if (hour < sunTimes.sunrise - TWILIGHT_HOURS || hour >= sunTimes.sunset + TWILIGHT_HOURS) {
    return "night";
  }
  if (hour < sunTimes.sunrise + GOLDEN_HOURS) {
    return "dawn";
  }
  if (hour < sunTimes.sunset - GOLDEN_HOURS) {
    return "day";
  }
  return "dusk";
}

// The sun (or the moon at night) moves in an arc:
// it comes up on the left, is highest in the middle, and goes down on the right.
// The sun's arc follows its real height, so a winter sun in the north stays low.
function getSkyLightPosition(hour, sunTimes) {
  let progress;
  let arcHeight;
  if (isSunUp(hour, sunTimes)) {
    progress = (hour - sunTimes.sunrise) / (sunTimes.sunset - sunTimes.sunrise);
    const realArcHeight = Math.round(SUN_ARC_HEIGHT * Math.sin(toRadians(sunTimes.highestAngle)));
    arcHeight = Math.max(MIN_SUN_ARC_HEIGHT, realArcHeight);
  } else {
    const nightLength = 24 - (sunTimes.sunset - sunTimes.sunrise);
    const hoursSinceSunset = (hour - sunTimes.sunset + 24) % 24;
    progress = hoursSinceSunset / nightLength;
    arcHeight = MOON_ARC_HEIGHT;
  }

  return {
    x: Math.round(20 + progress * (WIDTH - 40)),
    y: Math.round(HORIZON_Y - 6 - Math.sin(progress * Math.PI) * arcHeight),
  };
}
