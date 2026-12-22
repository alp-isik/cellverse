// Small animals of the shore and the trees: an owl that sits in a tree at night, turns its head and hoots, a squirrel
// that runs over the meadow, and a frog that jumps into the lake. They are drawn here, letter by letter: one letter is
// a pixel of the fine grid.

import { LAYER, LIGHT, getNumber } from "../engine/numbers.js";
import { getRandom, step } from "../engine/math.js";

// The colors of the letters. e is the eye of the owl: it has its own light.
const COLORS = {
  a: "#2e231d",
  b: "#6b5241",
  c: "#957a5a",
  d: "#cdb892",
  k: "#3a332c",
  r: "#a4502a",
  s: "#c46d3a",
  t: "#8a3f22",
  w: "#efe2cd",
  g: "#4f7a34",
  h: "#7fa648",
  m: "#36561f",
};
const LETTERS = Object.keys(COLORS);
export const CRITTER_COLORS = Object.values(COLORS);

const OWL_BODY = [
  ".abcbccbcba.",
  ".abccbbccba.",
  "abbcbccbcbba",
  "abbccbbccbba",
  "abbcbccbcbba",
  ".abbcbbcbba.",
  ".abbbccbbba.",
  "..abbbbbba..",
  "...k.kk.k...",
];
const OWL_HEAD = {
  front: [
    "..aa....aa..",
    "..abbbbbba..",
    ".abbddddbba.",
    ".abdeaedeba.",
    ".abdadkadba.",
    ".abbdkkdbba.",
    "..abbddbba..",
  ],
  right: [
    "...aa...aa..",
    "..abbbbbbba.",
    ".abbbbdddba.",
    ".abbbdeadea.",
    ".abbbdadkka.",
    ".abbbbddkba.",
    "..abbbbdba..",
  ],
  left: [
    "..aa...aa...",
    ".abbbbbbba..",
    ".abdddbbbba.",
    ".aedaedbbba.",
    ".akkdadbbba.",
    ".abkddbbbba.",
    "..abdbbbba..",
  ],
  blink: [
    "..aa....aa..",
    "..abbbbbba..",
    ".abbddddbba.",
    ".abdaaaadba.",
    ".abdddkddba.",
    ".abbdkkdbba.",
    "..abbddbba..",
  ],
};
const SQUIRREL = {
  sit: [
    ".tt.......",
    "tstt..r...",
    "tsstt.rrr.",
    ".tsst.rkrr",
    "..tstrrrr.",
    "..tstrrw..",
    "...ttrrww.",
    "...trrrw..",
    "...rrrrw..",
    "...rr.rr..",
  ],
  run: [
    [
      "..............",
      ".ttt......r...",
      "tssstt...rrrr.",
      ".tttsstrrrrkrr",
      "....ttrrrrrrr.",
      ".....rrwwwrr..",
      "....rr....rr..",
    ],
    [
      "..............",
      ".........r....",
      ".ttttt..rrrr..",
      "tsssssrrrrrkr.",
      ".tttttrrrrrrr.",
      "....rrrwwrrrr.",
      "...rr.......rr",
    ],
  ],
};
const FROG = {
  sit: ["....h..", "..ghkg.", ".gghhhh", "gmgghh.", ".mm.mm."],
  jump: ["......hh.", "...ggghkh", ".gghhhh..", "mm..mm...", "m........"],
};

// An owl can hoot once in every slot.
const HOOT = { slot: 74, chance: 0.55 };

// The seconds since the owl began to hoot, or null. The sound asks the same.
export function getHoot(time) {
  const slot = Math.floor(time / HOOT.slot);
  if (getRandom(slot, 81) > HOOT.chance) {
    return null;
  }
  const seconds = time - (slot + 0.2 + 0.5 * getRandom(slot, 82)) * HOOT.slot;
  return seconds >= 0 && seconds < 5 ? seconds : null;
}

export function makeCritters(unit) {
  // On the coarse grid each second pixel is enough.
  const every = 2 / unit;

  function draw(field, rows, left, top, side, foot) {
    const width = Math.ceil(rows[0].length / every);
    const height = Math.ceil(rows.length / every);
    if (!field.mark(left, top, width, height)) {
      return;
    }
    for (let y = 0; y < height; y++) {
      const row = rows[y * every];
      for (let x = 0; x < width; x++) {
        const at = x * every;
        const letter = row[side > 0 ? at : row.length - 1 - at];
        if (letter === "e") {
          field.put(left + x, top + y, getNumber(LAYER.lights, LIGHT.eye), foot);
        } else if (letter !== ".") {
          field.put(
            left + x,
            top + y,
            getNumber(LAYER.critters, LETTERS.indexOf(letter) + 1),
            foot,
          );
        }
      }
    }
  }

  // The owl looks around in jumps, like owls do, with long rests. place: { x, y } of its feet, and foot of its tree.
  function drawOwl(field, place, time, shift) {
    const hoot = getHoot(time);
    const look = Math.floor(time / 3.7);
    const chance = getRandom(look, 83);
    let head = chance < 0.28 ? "left" : chance < 0.56 ? "right" : "front";
    if (hoot !== null) {
      head = "front";
    }
    const isBlinking = time % 3.7 < 0.16 && getRandom(look, 84) < 0.5;
    if (isBlinking) {
      head = "blink";
    }
    // It swells when it hoots.
    const swell = hoot !== null && (hoot < 0.8 || hoot > 3) ? 1 : 0;
    const x = Math.round(place.x * unit) - Math.round(6 / every) + shift;
    const y = Math.round(place.y * unit);
    draw(field, OWL_BODY, x, y - Math.ceil(OWL_BODY.length / every), 1, place.foot);
    draw(
      field,
      OWL_HEAD[head],
      x,
      y - Math.ceil((OWL_BODY.length + OWL_HEAD.front.length + swell - 1) / every),
      1,
      place.foot,
    );
  }

  // The squirrel runs in short dashes, and sits up between them.
  function drawSquirrel(field, { seconds, seed }, { from, to, foot }, getShift) {
    const side = getRandom(seed, 6) < 0.5 ? 1 : -1;
    const dash = Math.floor(seconds / 2.4);
    const into = Math.min(1, (seconds % 2.4) / 1.3);
    const steps = 8;
    const isThere = dash >= steps;
    if (isThere) {
      return;
    }
    const spot = (i) =>
      from +
      ((to - from) * (i + (i > 0 && i < steps ? 0.7 * (getRandom(seed, i) - 0.5) : 0))) / steps;
    const at = spot(dash) + (spot(dash + 1) - spot(dash)) * step(into, 0, 1);
    const x = side > 0 ? at : from + to - at;
    const isRunning = into < 1;
    const hop = isRunning ? Math.abs(Math.sin(seconds * 11)) * 2.4 : 0;
    const rows = isRunning ? SQUIRREL.run[Math.floor(seconds * 7) % 2] : SQUIRREL.sit;
    const row = foot + 3 * Math.sin(seconds * 0.4 + seed);
    const top = Math.round((row - hop) * unit) - Math.ceil(rows.length / every);
    draw(
      field,
      rows,
      Math.round(x * unit) + getShift(row),
      top,
      side * (isRunning || getRandom(seed, dash) < 0.7 ? 1 : -1),
      Math.floor(row),
    );
  }

  // The frog sits at the edge of the water for a while, and jumps in. Gives its ring.
  function drawFrog(field, { seconds, seed }, { x, foot }, getShift) {
    const wait = 9 + 9 * getRandom(seed, 7);
    const shift = getShift(foot);
    if (seconds < wait) {
      draw(
        field,
        FROG.sit,
        Math.round(x * unit) + shift,
        Math.round(foot * unit) - Math.ceil(FROG.sit.length / every),
        1,
        280,
      );
      return [];
    }
    const flight = (seconds - wait) / 0.55;
    if (flight > 1) {
      return seconds - wait < 5 ? [[x + 17, foot - 11, seconds - wait - 0.55, 1]] : [];
    }
    const at = { x: x + 15 * flight, y: foot - 9 * flight - 26 * flight * (1 - flight) };
    draw(
      field,
      FROG.jump,
      Math.round(at.x * unit) + shift,
      Math.round(at.y * unit) - Math.ceil(FROG.jump.length / every),
      1,
      280,
    );
    return [];
  }

  return { drawOwl, drawSquirrel, drawFrog };
}
