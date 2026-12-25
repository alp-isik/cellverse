// Where the moon stands above the Earth at a moment: the point that has it straight overhead.
// The short formula of the Astronomical Almanac, right to about 0.3 degrees. Each wave is one swing of its path.
import { DEGREES } from "../sphere.js";
import { getDays, getPointUnder } from "./sun.js";

const DAYS_PER_CENTURY = 36525;

// Returns { latitude, longitude } in degrees, north and east positive.
export function getMoonPoint(date) {
  const centuries = getDays(date) / DAYS_PER_CENTURY;
  const wave = (start, speed) => Math.sin((start + speed * centuries) * DEGREES);
  const along =
    218.32 +
    481267.881 * centuries +
    6.29 * wave(135.0, 477198.87) -
    1.27 * wave(259.3, -413335.36) +
    0.66 * wave(235.7, 890534.22) +
    0.21 * wave(269.9, 954397.74) -
    0.19 * wave(357.5, 35999.05) -
    0.11 * wave(186.5, 966404.03);
  const above =
    5.13 * wave(93.3, 483202.02) +
    0.28 * wave(228.2, 960400.89) -
    0.28 * wave(318.3, 6003.15) -
    0.17 * wave(217.6, -407332.21);
  return getPointUnder(date, along, above);
}

// The point under the north of the moon. Its axis stands almost straight on the path of the sun, 1.5 degrees off.
export const getMoonNorth = (date) => getPointUnder(date, 0, 90);
