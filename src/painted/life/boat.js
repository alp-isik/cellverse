// The boat at the jetty: one solid body that rolls a little, goes up and down with the water and pulls softly at its rope.
// In the ice it lies still. The graphics card draws it between its pixels (boatOver in engine/shaders.js), so it glides.
// Without a card it only goes up and down, as a whole and by whole pixels.

import { LAYER, getNumber } from "../engine/numbers.js";
import { mirrorColumn } from "./water-life.js";

const DEGREE = Math.PI / 180;
const ROLL_SECONDS = 3.7;
// A second, slower roll, so 2 swings are never the same.
const SLOW_SECONDS = 6.1;
const ROPE_STEPS = 26;

const swing = (time, seconds, late = 0) => Math.sin((time / seconds) * 2 * Math.PI + late);

// How it lies at a moment: x and y in units from its place, and turn, its angle.
export function getBoatMove(time, wind, isAfloat) {
  if (!isAfloat) {
    return { x: 0, y: 0, turn: 0 };
  }
  const roll = 0.72 * swing(time, ROLL_SECONDS) + 0.28 * swing(time, SLOW_SECONDS, 1);
  return {
    x: (0.25 + 0.5 * wind) * swing(time, SLOW_SECONDS, 2.2),
    y: (0.4 + 0.45 * wind) * swing(time, ROLL_SECONDS, 1.4),
    turn: (0.95 + 1.5 * wind) * DEGREE * roll,
  };
}

// The small rings that the hull sends out when it dips: [x, y, age, strength], see life.js.
export function getBoatRings(time, wind, { x, y }) {
  return [0, 1].map((side) => {
    const age = (time + (side * ROLL_SECONDS) / 2) % ROLL_SECONDS;
    return [x + (side === 0 ? -12 : 15), y + (side === 0 ? 4 : -3), age, 0.26 + 0.3 * wind];
  });
}

// boat: the thing from land.js. place: its data in the view. move: from getBoatMove. rope: the numbers of its colors.
export function drawFlatBoat(field, boat, { place, move, shift, isAfloat, layer, rope, unit }) {
  const { numbers, width, height, foot } = boat;
  const left = boat.left + shift + Math.round(place.move.x * unit);
  const top = boat.top + Math.round((place.move.y + move.y) * unit);
  field.mark(left, top, width, height + 14 * unit);
  drawFlatRope(field, boat, { place, shift, move, rope, unit });
  for (let column = 0; column < width; column++) {
    let bottom = -1;
    for (let line = 0; line < height; line++) {
      const number = numbers[line * width + column];
      if (number > 0) {
        field.put(left + column, top + line, number, foot);
        bottom = top + line;
      }
    }
    if (bottom >= 0 && isAfloat) {
      mirrorColumn(field, left + column, bottom, 12 * unit, layer, foot);
    }
  }
}

function drawFlatRope(field, boat, { place, shift, move, rope, unit }) {
  const { from, to, sag } = place.rope;
  const end = { x: to.x + place.move.x, y: to.y + place.move.y + move.y };
  for (let i = 0; i <= ROPE_STEPS; i++) {
    const share = i / ROPE_STEPS;
    const x = from.x + (end.x - from.x) * share;
    const y = from.y + (end.y - from.y) * share + 4 * sag * share * (1 - share);
    const [column, line] = [boat.left + shift + x * unit, boat.top + y * unit].map(Math.round);
    field.put(column, line, rope[i % 2], boat.foot);
  }
}

// The numbers of 2 colors of a painted rope: the lighter and the darker strand.
export function getRopeNumbers(palette, layer) {
  const find = (wanted) => {
    const away = palette.map((color) => Math.hypot(...color.map((value, i) => value - wanted[i])));
    return getNumber(layer, away.indexOf(Math.min(...away)) + 1);
  };
  return [find([186, 158, 104]), find([112, 86, 52])];
}

// True for the pixels that the boat can cover: water, and what stands farther away. It never changes while nothing in the
// still land does.
export function getBoatRoom(field, { left, top, width, height, foot }, getIndex) {
  const room = new Uint16Array(width * height);
  for (let i = 0; i < room.length; i++) {
    const at = getIndex(left + (i % width), top + Math.floor(i / width));
    room[i] = field.depth[at] <= foot || field.still[at] >= LAYER.water * 64 ? 1 : 0;
  }
  return room;
}
