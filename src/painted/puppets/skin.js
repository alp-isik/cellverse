// The skin of a painted part, like an arm: a net of small squares over the picture. Each corner of the net goes with the
// bones near it, so the part bends softly at its joints. A bone goes from one joint of the chain to the next.

import { step } from "../engine/math.js";

// The room of a corner in the list of the graphics card: its place, its place in the sheet, its row of colors (-1 for a part
// in its own colors), and a color that it is multiplied with, with how much of it shows.
export const CORNER_NUMBERS = 9;
const CELL = 9;
// How far from a joint the skin still bends, as a share of the width of the part.
const SOFT = 0.34;
const BLACK = [0, 0, 0];

// How far along the chain the nearest point of it is, and how long the chain is up to each joint.
function measureChain(chain) {
  const ends = [0];
  for (let i = 1; i < chain.length; i++) {
    const [a, b] = [chain[i - 1], chain[i]];
    ends.push(ends[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const getAlong = (x, y) => {
    let best = Infinity;
    let along = 0;
    for (let i = 1; i < chain.length; i++) {
      const [ax, ay] = chain[i - 1];
      const [wayX, wayY] = [chain[i][0] - ax, chain[i][1] - ay];
      const long = wayX * wayX + wayY * wayY;
      const share = Math.min(1, Math.max(0, ((x - ax) * wayX + (y - ay) * wayY) / long));
      const far = Math.hypot(x - ax - wayX * share, y - ay - wayY * share);
      if (far < best) {
        best = far;
        along = ends[i - 1] + share * (ends[i] - ends[i - 1]);
      }
    }
    return along;
  };
  return { ends, getAlong };
}

// part: { x, y, width, height, chain } from puppets.json. bones: how many bones its chain has; the rest of the chain only
// marks places. columns and rows: its net, when the part has one. shape(x, y): how far a corner goes with the hair or the ear, from 0 to 1.
export function makeSkin(part, { bones = part.chain.length - 1, shape = null } = {}) {
  const { width, height } = part;
  const chain = part.chain.slice(0, bones + 1);
  const columns = part.columns ?? Math.max(1, Math.round(width / CELL));
  const rows = part.rows ?? Math.max(1, Math.round(height / CELL));
  const { ends, getAlong } = measureChain(chain);
  const soft = Math.max(5, SOFT * Math.min(width, height));
  const count = (columns + 1) * (rows + 1);
  const places = new Float32Array(count * 2);
  const shares = new Float32Array(count * bones);
  const loose = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = ((i % (columns + 1)) / columns) * width;
    const y = (Math.floor(i / (columns + 1)) / rows) * height;
    places.set([x, y], i * 2);
    loose[i] = shape === null ? 0 : shape(x, y);
    const along = getAlong(x, y);
    // How much of a corner has passed each joint.
    let rest = 1;
    for (let bone = 0; bone < bones; bone++) {
      const passed =
        bone + 1 < bones ? step(along, ends[bone + 1] - soft, ends[bone + 1] + soft) : 0;
      shares[i * bones + bone] = rest * (1 - passed);
      rest *= passed;
    }
  }
  // The direction of each bone as it is painted: 0 is straight down, more turns its end to the right.
  const turns = chain.slice(1).map(([x, y], i) => getTurn(x - chain[i][0], y - chain[i][1]));
  const lengths = chain.slice(1).map((_, i) => ends[i + 1] - ends[i]);
  return { part, chain, columns, rows, count, places, shares, loose, turns, lengths, bones };
}

export const getTurn = (x, y) => Math.atan2(x, y);

// The place at the end of a bone.
export const go = ([x, y], turn, length) => [
  x + Math.sin(turn) * length,
  y + Math.cos(turn) * length,
];

// Collects the corners of all parts of one frame for the graphics card.
export function makeSkinList(most) {
  const numbers = new Float32Array(most * 4 * CORNER_NUMBERS);
  // The corners of the part that is bent right now.
  const bent = new Float32Array(2 * 1024);
  let squares = 0;

  // start: where the first joint is. turns: the direction of each bone now. longer: how long each bone is now, as a share of
  // its painted length. loose: how far what is loose moves, [x, y]. flare: how much wider the free end is, for a skirt. row, color and alpha: see CORNER_NUMBERS. edge: { row,
  // alpha, grow }: a thin shade behind the part, a bit to the right and lower, that lets it stand out. isTurned: the part is used for
  // the other side, like a right arm for the left one.
  function add(
    skin,
    {
      start,
      turns,
      longer = 1,
      flare = 1,
      loose = [0, 0],
      row,
      color,
      alpha = 1,
      edge = null,
      isTurned = false,
    },
  ) {
    const { part, chain, columns, rows, count, places, shares, bones } = skin;
    if ((squares + 2 * columns * rows) * 4 * CORNER_NUMBERS > numbers.length) {
      return;
    }
    bent.fill(0, 0, count * 2);
    let joint = start;
    for (let bone = 0; bone < bones; bone++) {
      const own = skin.turns[bone];
      const turn = (turns[bone] ?? own) * (isTurned ? -1 : 1);
      const [c, s] = [Math.cos(turn - own), Math.sin(turn - own)];
      const [wayX, wayY] = [Math.sin(own), Math.cos(own)];
      const [fromX, fromY] = chain[bone];
      for (let i = 0; i < count; i++) {
        const share = shares[i * bones + bone];
        if (share === 0) {
          continue;
        }
        let x = places[i * 2] - fromX;
        let y = places[i * 2 + 1] - fromY;
        if (flare !== 1) {
          x *= 1 + ((flare - 1) * Math.max(0, y)) / part.height;
        }
        if (longer !== 1) {
          // Only along the bone: the part does not get thicker.
          const more = (x * wayX + y * wayY) * (longer - 1);
          x += more * wayX;
          y += more * wayY;
        }
        bent[i * 2] += share * (joint[0] + x * c + y * s);
        bent[i * 2 + 1] += share * (joint[1] - x * s + y * c);
      }
      joint = go(joint, turn, skin.lengths[bone] * longer);
    }
    if (loose[0] !== 0 || loose[1] !== 0) {
      for (let i = 0; i < count; i++) {
        bent[i * 2] += loose[0] * skin.loose[i];
        bent[i * 2 + 1] += loose[1] * skin.loose[i];
      }
    }
    if (isTurned) {
      for (let i = 0; i < count; i++) {
        bent[i * 2] = 2 * start[0] - bent[i * 2];
      }
    }
    if (edge !== null) {
      putSquares(skin, edge.grow, edge.row, BLACK, edge.alpha);
    }
    putSquares(skin, 0, row, color, alpha);
  }

  // Writes the bent net as squares. grow: how far they are moved to the right and down.
  function putSquares({ part, columns, rows, places }, grow, row, color, alpha) {
    const [red, green, blue] = color;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const corner = y * (columns + 1) + x;
        let at = squares * 4 * CORNER_NUMBERS;
        for (let k = 0; k < 4; k++) {
          const i = corner + (k & 1) + (k >> 1) * (columns + 1);
          numbers[at] = bent[i * 2] + grow;
          numbers[at + 1] = bent[i * 2 + 1] + grow;
          numbers[at + 2] = part.x + places[i * 2];
          numbers[at + 3] = part.y + places[i * 2 + 1];
          numbers[at + 4] = row;
          numbers[at + 5] = red;
          numbers[at + 6] = green;
          numbers[at + 7] = blue;
          numbers[at + 8] = alpha;
          at += CORNER_NUMBERS;
        }
        squares += 1;
      }
    }
  }

  // A net that is worked out already, like the wing of a bird. part: { x, y, width, height, columns, rows, full (the squares with
  // something in them) }. points: where each corner is. shade: how light a row of the part is, by its height in it, or light for all of it.
  // facing: 1 leaves out the squares that we see from behind, and -1 the others.
  function addNet(part, points, { row, shade = null, light = 1, facing = 0, alpha = 1 }) {
    const { columns, rows, full } = part;
    if ((squares + full.length) * 4 * CORNER_NUMBERS > numbers.length) {
      return;
    }
    for (const square of full) {
      const column = square % columns;
      const line = Math.floor(square / columns);
      const corner = line * (columns + 1) + column;
      const [a, b, c] = [points[corner], points[corner + 1], points[corner + columns + 1]];
      const d = points[corner + columns + 2];
      if (facing !== 0) {
        const area = (d[0] - a[0]) * (c[1] - b[1]) - (d[1] - a[1]) * (c[0] - b[0]);
        if (area * facing <= 0) {
          continue;
        }
      }
      let at = squares * 4 * CORNER_NUMBERS;
      for (let k = 0; k < 4; k++) {
        const y = ((line + (k >> 1)) / rows) * part.height;
        const own = shade === null ? light : shade(y);
        const point = k === 0 ? a : k === 1 ? b : k === 2 ? c : d;
        numbers[at] = point[0];
        numbers[at + 1] = point[1];
        numbers[at + 2] = part.x + ((column + (k & 1)) / columns) * part.width;
        numbers[at + 3] = part.y + y;
        numbers[at + 4] = row;
        numbers[at + 5] = own;
        numbers[at + 6] = own;
        numbers[at + 7] = own;
        numbers[at + 8] = alpha;
        at += CORNER_NUMBERS;
      }
      squares += 1;
    }
  }

  // A line in one color, like the thin leg of a bird.
  function addLine(from, to, width, { row, color, alpha = 1 }) {
    if ((squares + 1) * 4 * CORNER_NUMBERS > numbers.length) {
      return;
    }
    const [x, y] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(x, y) || 1;
    const aside = [(-y / long) * (width / 2), (x / long) * (width / 2)];
    let at = squares * 4 * CORNER_NUMBERS;
    for (let k = 0; k < 4; k++) {
      const end = k >> 1 ? to : from;
      const side = k & 1 ? 1 : -1;
      numbers.set(
        [end[0] + side * aside[0], end[1] + side * aside[1], 0, 0, row, ...color, alpha],
        at,
      );
      at += CORNER_NUMBERS;
    }
    squares += 1;
  }

  // Moves all corners since a mark: a puppet is bent around its own feet, and then it gets its cell in the sheet.
  function moveSince(mark, x, y) {
    for (
      let at = mark * 4 * CORNER_NUMBERS;
      at < squares * 4 * CORNER_NUMBERS;
      at += CORNER_NUMBERS
    ) {
      numbers[at] += x;
      numbers[at + 1] += y;
    }
  }

  function dropSince(mark) {
    squares = mark;
  }

  // Gives { numbers, squares }, and starts an empty list.
  function take() {
    const list = { numbers, squares };
    squares = 0;
    return list;
  }

  return { add, addNet, addLine, numbers, moveSince, dropSince, take, getMark: () => squares };
}
