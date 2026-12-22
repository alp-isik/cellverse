// The boat at the jetty. Bow and stern go up and down in turn, in 3.5 seconds. The wind makes it a bit more. In the
// ice it lies still.

import { mirrorColumn } from "./water-life.js";

const ROCK_SECONDS = 3.5;

// boat: the thing from land.js. place: { boatLeft, boatMiddle }, in units from the left edge of its painting.
export function drawBoat(field, boat, { place, time, shift, wind, isAfloat, layer, unit }) {
  const { numbers, width, height, left, top, foot } = boat;
  const turn = (time / ROCK_SECONDS) * 2 * Math.PI;
  const strength = isAfloat ? unit * (0.75 + 0.7 * wind) : 0;
  const fromX = place.boatLeft * unit;
  field.mark(left + fromX + shift, top - 2 * unit, width - fromX, height + 18 * unit);
  for (let column = fromX; column < width; column++) {
    const side = (column / unit - place.boatMiddle) / 22;
    const lift = Math.round(strength * (0.5 * Math.sin(turn) + 0.72 * Math.sin(turn + 1.4) * side));
    const x = left + column + shift;
    let bottom = -1;
    for (let line = 0; line < height; line++) {
      const number = numbers[line * width + column];
      if (number === 0) {
        continue;
      }
      field.put(x, top + line + lift, number, foot);
      bottom = top + line + lift;
    }
    if (bottom >= 0 && isAfloat) {
      mirrorColumn(field, x, bottom, 12 * unit, layer, foot);
    }
  }
}
