// Where the sun stands above the Earth at a moment: the point that has it straight overhead.
// The short formulas of the Astronomical Almanac, right to about 0.01 degrees until 2050.
const DEGREES = Math.PI / 180;
const J2000_NOON = Date.UTC(2000, 0, 1, 12);
const MS_PER_DAY = 86400000;

function toHalfTurn(degrees) {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

// Returns { latitude, longitude } in degrees, north and east positive.
export function getSunPoint(date) {
  const days = (date.getTime() - J2000_NOON) / MS_PER_DAY;
  const meanLongitude = 280.46 + 0.9856474 * days;
  const anomaly = (357.528 + 0.9856003 * days) * DEGREES;
  const longitude =
    (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * DEGREES;
  const tilt = (23.439 - 0.0000004 * days) * DEGREES;

  const rightAscension =
    Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude)) / DEGREES;
  const siderealAngle = 280.46061837 + 360.98564736629 * days;
  return {
    latitude: Math.asin(Math.sin(tilt) * Math.sin(longitude)) / DEGREES,
    longitude: toHalfTurn(rightAscension - siderealAngle),
  };
}
