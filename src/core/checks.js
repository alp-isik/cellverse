// Checks for values the page reads back from the browser's storage or gets from an API, which can be
// broken or old.

// True for an object. typeof null is "object" too, so null needs its own check.
export function isObject(value) {
  if (typeof value === "object" && value !== null) {
    return true;
  }
  return false;
}

// True for a latitude and a longitude that are numbers on the Earth.
export function isOnEarth(latitude, longitude) {
  if (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  ) {
    return true;
  }
  return false;
}
