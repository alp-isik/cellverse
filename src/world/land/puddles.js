// The puddles on a path, and the rings of the rain on them.

import { pseudoRandom } from "../../core/math.js";
import { FINE_PIXEL, ctx, toFinePixel } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { getRainRingCount } from "../weather/rain.js";

// Puddles on a dirt path in the rain: flat pools of water at fixed places, away from the edges of
// the season. Only a season with puddle colors has them (spring and autumn, and the wet paths of some
// other scenes). Seen from the hill, a puddle is wide and flat, and its water mirrors the sky: it is
// light (puddleShine), with a dark band (puddle) along its far edge, where the far side of the path
// and the grass show in it. Its outline is uneven, some puddles have a second, smaller pool at one
// end, and wet mud and small drops of water lie around it. drawPuddleRings adds the rain rings.
const PUDDLE_COUNT = 7;
// How much darker the wet mud next to a puddle, and the tree in its far band, are.
const WET_MUD_DARKNESS = 0.12;
const TREE_IN_WATER_DARKNESS = 0.25;

// The place and size of puddle i, in grid steps: x is its left end, y its middle row.
function getPuddle(i) {
  return {
    x: toFinePixel(24 + i * 42 + pseudoRandom(i, 83) * 20),
    y: toFinePixel(176.5 + pseudoRandom(i, 84) * 1.5),
    width: toFinePixel(5 + pseudoRandom(i, 85) * 5),
  };
}

// The rows of one pool, top to bottom: { y, fromX, toX, isFar }. The middle row is the widest. Each end of
// the far and near rows is 1 to 3 fine pixels shorter, picked apart, so no pool is the same on both
// sides. seed keeps the pools apart.
function getPoolRows(x, middleY, width, seed) {
  const rows = [];
  for (let row = -1; row <= 1; row++) {
    let fromX = x;
    let toX = x + width;
    if (row !== 0) {
      fromX += FINE_PIXEL * (1 + Math.floor(pseudoRandom(seed * 3 + row, 86) * 3));
      toX -= FINE_PIXEL * (1 + Math.floor(pseudoRandom(seed * 3 + row, 87) * 3));
    }
    if (toX > fromX) {
      rows.push({ y: middleY + row * FINE_PIXEL, fromX, toX, isFar: row === -1 });
    }
  }
  return rows;
}

// All rows of puddle i: the main pool, and on about half of them a smaller pool that runs on from
// its right end, a fine pixel higher or lower.
function getPuddleRows(puddle, i) {
  const rows = getPoolRows(puddle.x, puddle.y, puddle.width, i);
  if (pseudoRandom(i, 90) < 0.5) {
    const width = toFinePixel(2 + pseudoRandom(i, 91) * 2);
    const shiftY = pseudoRandom(i, 92) < 0.5 ? -FINE_PIXEL : FINE_PIXEL;
    rows.push(
      ...getPoolRows(puddle.x + puddle.width - FINE_PIXEL, puddle.y + shiftY, width, i + 50),
    );
  }
  return rows;
}

export function drawPuddles(colors) {
  if (colors.puddle === undefined) {
    return;
  }
  const mudColor = mixColors(colors.walkPath, "#000000", WET_MUD_DARKNESS);
  const treeColor = mixColors(colors.puddle, "#000000", TREE_IN_WATER_DARKNESS);
  for (let i = 0; i < PUDDLE_COUNT; i++) {
    const puddle = getPuddle(i);
    const rows = getPuddleRows(puddle, i);
    // Wet mud: a fine pixel past the ends of each row, and under some of the near row.
    ctx.fillStyle = mudColor;
    rows.forEach((row) => {
      ctx.fillRect(row.fromX - FINE_PIXEL, row.y, FINE_PIXEL, FINE_PIXEL);
      ctx.fillRect(row.toX, row.y, FINE_PIXEL, FINE_PIXEL);
    });
    // The near row of the main pool: its rows come first (see getPuddleRows).
    const nearRow = rows.find((row) => row.y === puddle.y + FINE_PIXEL);
    ctx.fillRect(
      nearRow.fromX + FINE_PIXEL,
      nearRow.y + FINE_PIXEL,
      toFinePixel((nearRow.toX - nearRow.fromX) / 2),
      FINE_PIXEL,
    );
    // The water: the sky in it, and the dark band of the far side on its far row.
    rows.forEach((row) => {
      ctx.fillStyle = row.isFar ? colors.puddle : colors.puddleShine;
      ctx.fillRect(row.fromX, row.y, row.toX - row.fromX, FINE_PIXEL);
    });
    // A tree on the far side of the path, as a darker spot in the band of the main pool.
    const farRow = rows[0];
    const treeX =
      farRow.fromX + toFinePixel(pseudoRandom(i, 88) * (farRow.toX - farRow.fromX - FINE_PIXEL));
    ctx.fillStyle = treeColor;
    ctx.fillRect(treeX, farRow.y, FINE_PIXEL, FINE_PIXEL);
    // Two small drops of water on the path, a few steps past each end of the puddle.
    ctx.fillStyle = colors.puddleShine;
    const leftEnd = Math.min(...rows.map((row) => row.fromX));
    const rightEnd = Math.max(...rows.map((row) => row.toX));
    [-1, 1].forEach((side, drop) => {
      const gap = 2 + pseudoRandom(i * 2 + drop, 93) * 3;
      const dropX = toFinePixel(side < 0 ? leftEnd - gap : rightEnd + gap);
      const dropY = toFinePixel(puddle.y + (pseudoRandom(i * 2 + drop, 94) - 0.5) * 2);
      ctx.fillRect(dropX, dropY, FINE_PIXEL * 2, FINE_PIXEL);
    });
  }
}

// Rain rings on the puddles: in a puddle, now and then, a dark ring on the light water that grows
// from a dot to a short line and fades. They move, so they are drawn in every frame. The rain sets how many puddles
// have rings, like the rings on the lakes (see getRainRingCount in weather/rain.js). colors are
// tinted already, so the rings get the night tint only once.
const PUDDLE_RING_SECONDS = 0.9;
// The puddles that get a ring first, so light rain spreads its rings along the whole path.
const PUDDLE_RING_ORDER = [3, 0, 5, 1, 6, 2, 4];

export function drawPuddleRings(colors, time) {
  if (colors.puddle === undefined) {
    return;
  }
  ctx.fillStyle = colors.puddle;
  const ringCount = getRainRingCount(PUDDLE_COUNT);
  for (const i of PUDDLE_RING_ORDER.slice(0, ringCount)) {
    const puddle = getPuddle(i);
    // Each puddle has its own moment, and the ring lands at a new place each time.
    const ringTime = time + i * 0.41;
    const round = Math.floor(ringTime / PUDDLE_RING_SECONDS);
    const age = (ringTime % PUDDLE_RING_SECONDS) / PUDDLE_RING_SECONDS;
    const halfWidth = toFinePixel(age * 1.5);
    const middleX = toFinePixel(
      puddle.x + 1 + pseudoRandom(i * 31 + round, 89) * (puddle.width - 2),
    );
    const fromX = Math.max(puddle.x, middleX - halfWidth);
    const toX = Math.min(puddle.x + puddle.width, middleX + halfWidth + FINE_PIXEL);
    ctx.globalAlpha = 0.8 * (1 - age);
    ctx.fillRect(fromX, puddle.y, toX - fromX, FINE_PIXEL);
  }
  ctx.globalAlpha = 1;
}
