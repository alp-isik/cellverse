// Birds in the air: gulls that cross the lake, a flock of small birds that comes to rest in a tree and leaves again,
// and bats at dusk.

import { BIRD, LAYER, getNumber } from "../engine/numbers.js";
import { WIDTH } from "../engine/grid.js";
import { getNoise, getRandom, step } from "../engine/math.js";

// Birds fly behind the trees: their foot is far away.
const FAR_FOOT = 1;
const GULL_SPEED = 25;
// How long a flock flies in, rests and is on its way out, in seconds.
const FLOCK = { arrive: 7, rest: 52, leave: 9 };
const FLOCK_COLORS = { d: BIRD.dark, b: BIRD.brown, w: BIRD.wing };
// A small bird from the side in 3 wing beats, and at rest. One letter is a pixel of the fine grid.
const FLIGHT = [
  ["..d....", "..dd...", ".dddddb", "..ddd..", "......."],
  [".......", "ddd....", "..ddddb", "..ddd..", "......."],
  [".......", ".......", ".dddddb", "..ddd..", "..dd..."],
];
const REST = [
  ["..dd.", ".ddddb", "ddddw.", "d.dd..", "..b..."],
  [".dd...", "bdddd.", ".wdddd", "..dd.d", "...b.."],
];
const BAT = [
  ["d.....d", "dd.d.dd", ".ddddd.", "...d..."],
  [".......", "..ddd..", "ddddddd", "d..d..d"],
  ["...d...", ".ddddd.", "dd.d.dd", "d.....d"],
];

export function makeBirds(pieces, unit) {
  const gulls = Array.from({ length: 6 }, (_, i) => pieces["gull" + (i + 1)]);

  function drawPiece(field, { width, height, colors }, left, top, side) {
    if (!field.mark(left, top, width, height)) {
      return;
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const kind = colors[y * width + (side > 0 ? x : width - 1 - x)];
        if (kind > 0) {
          field.put(left + x, top + y, getNumber(LAYER.birds, kind), FAR_FOOT);
        }
      }
    }
  }

  // A small picture in letters. On the coarse grid each second pixel of it is enough.
  function drawLetters(field, rows, x, y, side, foot) {
    const every = 2 / unit;
    const width = Math.ceil(rows[0].length / every);
    const height = Math.ceil(rows.length / every);
    if (!field.mark(x, y, width, height)) {
      return;
    }
    for (let line = 0; line < height; line++) {
      const row = rows[line * every];
      for (let column = 0; column < width; column++) {
        const at = column * every;
        const letter = row[side > 0 ? at : rows[0].length - 1 - at];
        if (letter in FLOCK_COLORS) {
          field.put(x + column, y + line, getNumber(LAYER.birds, FLOCK_COLORS[letter]), foot);
        }
      }
    }
  }

  function drawGulls(field, { seconds, seed }, shift) {
    const count = 1 + Math.floor(getRandom(seed, 9) * 3);
    const side = getRandom(seed, 4) < 0.5 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const away = -30 - i * (24 + 12 * getRandom(i, seed)) + seconds * GULL_SPEED;
      const x = side > 0 ? away : WIDTH - away;
      const y =
        50 +
        getRandom(seed, 7) * 62 +
        (i % 2) * 13 +
        i * 3 +
        6 * Math.sin(seconds * 0.6 + i) -
        14 * Math.sin((seconds / 26) * Math.PI);
      const beat = (seconds * 1.35 + i * 0.37) % 4;
      const frame = beat < 2.4 ? Math.floor(((beat % 0.8) / 0.8) * gulls.length) : 2;
      drawPiece(field, gulls[frame], Math.round(x * unit) + shift, Math.round(y * unit), side);
    }
  }

  // perches: the places in the crown of a tree where a small bird can sit, { x, y }, and foot, the row of the tree.
  function drawFlock(field, { seconds, seed }, { perches, foot }, shift) {
    const side = getRandom(seed, 5) < 0.5 ? 1 : -1;
    const count = 6 + Math.floor(getRandom(seed, 6) * 5);
    const home = { x: side > 0 ? -60 : WIDTH + 60, y: 60 + 50 * getRandom(seed, 8) };
    for (let i = 0; i < count; i++) {
      const perch = perches[Math.floor(getRandom(i, seed) * perches.length)];
      const late = getRandom(i, seed + 1) * 2.6;
      const time = seconds - late;
      const leaveAt = FLOCK.arrive + FLOCK.rest;
      if (time < 0) {
        continue;
      }
      if (time >= FLOCK.arrive && time < leaveAt) {
        // It hops and turns now and then.
        const turn = Math.floor(time / (2.5 + 3 * getRandom(i, 3)));
        const hop = getRandom(i, turn) > 0.7 ? 1 : 0;
        const x = perch.x + (getRandom(i, turn + 7) - 0.5) * 3;
        drawLetters(
          field,
          REST[getRandom(i, turn + 3) > 0.5 ? 1 : 0],
          Math.round(x * unit) + shift,
          Math.round((perch.y - 2.5) * unit) - hop,
          1,
          foot,
        );
        continue;
      }
      const isLeaving = time >= leaveAt;
      const share = isLeaving ? (time - leaveAt) / FLOCK.leave : 1 - time / FLOCK.arrive;
      if (share > 1) {
        continue;
      }
      const goal = isLeaving ? { x: WIDTH - home.x, y: home.y - 20 } : home;
      const along = share ** 1.25;
      const wide = Math.sin(share * Math.PI) * (20 + 16 * getRandom(i, 12));
      const x = perch.x + (goal.x - perch.x) * along + 7 * Math.sin(time * 1.9 + i * 2);
      const y = perch.y + (goal.y - perch.y) * share - wide + 5 * Math.sin(time * 2.7 + i * 1.3);
      const frame = Math.floor(time * 11 + i) % 4;
      const heading = isLeaving ? Math.sign(goal.x - perch.x) : Math.sign(perch.x - goal.x);
      drawLetters(
        field,
        FLIGHT[frame === 3 ? 1 : frame],
        Math.round(x * unit) + shift,
        Math.round(y * unit),
        heading,
        foot,
      );
    }
  }

  // Bats fly like they mean another way each moment.
  function drawBats(field, { seconds, seed }, shift) {
    const count = 2 + Math.floor(getRandom(seed, 6) * 2);
    for (let i = 0; i < count; i++) {
      const path = (seed % 97) + i * 13;
      const fade = step(seconds, 0, 3) - step(seconds, 44, 50);
      const x =
        60 + 520 * getNoise(seconds / 6.5, path) + 26 * (getNoise(seconds * 1.4, path + 3) - 0.5);
      const y =
        -20 +
        fade * (70 + 130 * getNoise(seconds / 4.5, path + 5)) +
        22 * (getNoise(seconds * 1.9, path + 7) - 0.5);
      const frame = Math.floor(seconds * 13 + i * 2) % 4;
      drawLetters(
        field,
        BAT[frame === 3 ? 1 : frame],
        Math.round(x * unit) + shift,
        Math.round(y * unit),
        1,
        400,
      );
    }
  }

  return { drawGulls, drawFlock, drawBats };
}
