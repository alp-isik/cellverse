// Life on the water: 2 ducks that swim where they want, dive, and come when somebody throws bread, and a fish that
// jumps. Each of them leaves rings on the water, for the screen.

import { FALLING, FAMILY, LAYER, getNumber, getLayer, withFamily } from "../engine/numbers.js";
import { getDither, getNoise, getRandom, mix, step } from "../engine/math.js";

// A duck dives now and then: the time is cut in slots, and in some of them it is under water for a few seconds.
const DIVE = { slot: 47, seconds: 4.5, chance: 0.3 };
const FISH = { seconds: 1.1, height: 13, length: 17 };

export function makeWaterLife(pieces, layer, unit) {
  // Where a duck is without any bread: a slow way that never repeats.
  function getOwnPlace(duck, time) {
    return {
      x:
        duck.x +
        (getNoise(time / 33, duck.seed) - 0.5) * 2 * duck.reach +
        (getNoise(time / 9, duck.seed + 4) - 0.5) * 9,
      foot: duck.foot + (getNoise(time / 41, duck.seed + 8) - 0.5) * 11,
    };
  }

  function getPlace(duck, index, time, feeding) {
    const own = getOwnPlace(duck, time);
    if (feeding === null) {
      return own;
    }
    const comes =
      step(time, feeding.start + 2, feeding.start + 17) *
      (1 - step(time, feeding.end + 1, feeding.end + 24));
    const x = feeding.x + feeding.side * (24 + 21 * index) + 5 * Math.sin(time * 0.33 + index * 2);
    const [px, foot] = mix([own.x, own.foot, 0], [x, 255 + 5 * index, 0], comes);
    return { x: px, foot };
  }

  // Draws the ducks, and gives their rings: [x, y, age, strength].
  function drawDucks(field, ducks, time, { feeding, getShift }) {
    const rings = [];
    ducks.forEach((duck, index) => {
      const place = getPlace(duck, index, time, feeding);
      const before = getPlace(duck, index, time - 0.6, feeding);
      const slot = Math.floor(time / DIVE.slot);
      const dive =
        getRandom(slot, duck.seed) < DIVE.chance && feeding === null
          ? time - (slot + 0.4) * DIVE.slot
          : -1;
      if (dive > 0 && dive < DIVE.seconds + 3) {
        const at = getPlace(duck, index, time - dive, feeding);
        if (dive < 3) {
          rings.push([at.x, at.foot, dive, 0.9]);
        }
        if (dive < DIVE.seconds) {
          return;
        }
        rings.push([place.x, place.foot, dive - DIVE.seconds, 0.8]);
      }
      const speed = (place.x - before.x) / 0.6;
      const side =
        Math.abs(speed) > 0.4
          ? Math.sign(speed)
          : getRandom(Math.floor(time / 11), duck.seed) < 0.5
            ? 1
            : -1;
      const nods = getRandom(Math.floor(time / 2), duck.seed + 1) > 0.75 ? 1 : 0;
      drawFloating(field, pieces[duck.name], place, side, nods, getShift(place.foot));
      if (Math.abs(speed) > 1.2) {
        rings.push([place.x - side * 3, place.foot, (time * 0.8 + index * 0.5) % 1.6, 0.34]);
      } else {
        rings.push([place.x, place.foot, (time * 0.35 + index * 0.6) % 2.2, 0.2]);
      }
    });
    return rings;
  }

  function drawFloating(field, { width, height, colors }, { x, foot }, side, bob, shift) {
    const left = Math.round(x * unit - width / 2) + shift;
    const bottom = Math.round(foot * unit) + bob;
    if (!field.mark(left, bottom - height, width, height * 2)) {
      return;
    }
    for (let column = 0; column < width; column++) {
      for (let line = 0; line < height; line++) {
        const color = colors[line * width + (side > 0 ? column : width - 1 - column)];
        if (color > 0) {
          field.put(left + column, bottom - height + line, getNumber(layer, color), foot);
        }
      }
      mirrorColumn(field, left + column, bottom - 1, 4 * unit, layer, foot);
    }
  }

  // A fish that jumps in a bow, and its 2 rings. Gives the rings.
  function drawFish(field, { seconds, seed }, water, getShift) {
    const x = water.left + (water.right - water.left) * getRandom(seed, 14);
    const foot = water.top + 14 + (water.bottom - water.top - 34) * getRandom(seed, 15);
    const size = 0.45 + (0.75 * (foot - water.top)) / (water.bottom - water.top);
    const side = getRandom(seed, 16) < 0.5 ? 1 : -1;
    const share = seconds / FISH.seconds;
    const rings = [[x, foot, seconds, 1]];
    if (share > 1) {
      return seconds < 5
        ? [...rings, [x + side * FISH.length * size, foot, seconds - FISH.seconds, 1.2]]
        : [];
    }
    const length = Math.round(9 * unit * size * 0.62);
    const slope = -4 * (1 - 2 * share) * ((FISH.height * size) / (FISH.length * size));
    const middle = {
      x: (x + side * FISH.length * size * share) * unit,
      y: (foot - 4 * share * (1 - share) * FISH.height * size) * unit,
    };
    const shift = getShift(foot);
    field.mark(middle.x - length + shift, middle.y - length, length * 2, length * 2);
    for (let i = -length / 2; i <= length / 2; i++) {
      const along = i / (length / 2);
      const thick =
        along < -0.62 ? 1.6 : Math.max(1, unit * 1.5 * size * Math.sqrt(1 - along * along));
      const bend = Math.sqrt(1 + slope * slope);
      for (let j = 0; j < thick; j++) {
        const number = getNumber(LAYER.falling, j === 0 ? FALLING.fishDark : FALLING.fish);
        const px = Math.round(middle.x + (side * i) / bend) + shift;
        const py = Math.round(middle.y + (i * slope) / bend + j - thick / 2);
        if (py < foot * unit) {
          field.put(px, py, number, foot);
        }
      }
    }
    return rings;
  }

  return { drawDucks, drawFish };
}

// What stands in the water comes back upside down, darker, under its lowest pixel. Only the pixels of one layer (or
// snow on them) count, and only water takes them.
export function mirrorColumn(field, x, bottom, longest, layer, foot) {
  for (let down = 1; down <= longest; down++) {
    const number = field.read(x, bottom - down + 1);
    const own = getLayer(number);
    if (own !== layer && own !== LAYER.snow) {
      return;
    }
    if (down > longest * 0.6 && getDither(x, down) < (down / longest - 0.6) * 1.6 + 0.2) {
      continue;
    }
    if (field.isWater(x, bottom + down)) {
      field.put(x, bottom + down, withFamily(number, FAMILY.contact), foot);
    }
  }
}
