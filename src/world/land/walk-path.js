// The path along the front of each season, where the people walk (see people.js). Each season gives
// its own look: a dirt path in spring and autumn, a wooden boardwalk on the summer sand, and trodden
// snow in winter. The path goes on into the joins, and fades out with its side, like the grass.
// It is about 2 m wide, so it is 4.5 steps from its far edge to its near edge (see sizes.js).

import { FINE_PIXEL, WIDTH, ctx, toFinePixel, worldOffsetX } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { pseudoRandom } from "../../core/math.js";
import { getRainRingCount } from "../weather/rain.js";

export const WALK_PATH_TOP_Y = 175;
const WALK_PATH_BOTTOM_Y = 179.5;
// The boardwalk's planks run across the path, each this many grid steps wide.
const PLANK_WIDTH = 1.5;
// One mark (a pebble, a leaf or a footprint) on about this share of the fine columns.
const MARK_SHARE = 0.12;

// colors are the season's colors: walkPath is the path, walkPathEdge its 2 borders (and the gaps
// between the planks), walkPathMark the small things on it. hasPlanks makes it a boardwalk. fromX and
// toX limit it to a part of the width. The edges bend with the world x, so they line up from a season
// into a join.
export function drawWalkPath(colors, hasPlanks, fromX = 0, toX = WIDTH) {
  const look = {
    fill: colors.walkPath,
    edge: colors.walkPathEdge,
    mark: colors.walkPathMark,
    hasPlanks,
  };
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const worldX = x + worldOffsetX;
    const topY = WALK_PATH_TOP_Y + toFinePixel(Math.sin(worldX * 0.05) * 0.8);
    const bottomY = WALK_PATH_BOTTOM_Y + toFinePixel(Math.sin(worldX * 0.037 + 1) * 0.8);
    ctx.fillStyle = look.fill;
    ctx.fillRect(x, topY, FINE_PIXEL, bottomY - topY);
    ctx.fillStyle = look.edge;
    ctx.fillRect(x, topY, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, bottomY, FINE_PIXEL, FINE_PIXEL);

    // The step of the world x, so each plank gap and mark stays at its place in the world.
    const fineColumn = Math.round(worldX / FINE_PIXEL);
    if (look.hasPlanks && fineColumn % (PLANK_WIDTH / FINE_PIXEL) === 0) {
      ctx.fillRect(x, topY, FINE_PIXEL, bottomY - topY);
      continue;
    }
    if (pseudoRandom(fineColumn, 81) < MARK_SHARE) {
      const markY = topY + toFinePixel(1 + pseudoRandom(fineColumn, 82) * (bottomY - topY - 2));
      ctx.fillStyle = look.mark;
      ctx.fillRect(x, markY, FINE_PIXEL, FINE_PIXEL);
    }
  }
}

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

// Low path lights on the far side of a park path, about 0.8 m tall (see sizes.js). At night each one
// glows and throws a warm pool of light on the path. The light is not tinted, so it stays bright, like
// the cabin window. Only a season with a pathLightPost color has them (spring and autumn). They stand
// away from the edges of the season, so none vanishes in a slide.
// The places miss the trunks of the front trees and the bench in both seasons.
const PATH_LIGHT_XS = [40, 84, 128, 176, 212, 280];
const PATH_LIGHT_HEIGHT = 6.5;
const PATH_LIGHT_GLOW = "#ffd88a";

export function drawPathLights(colors) {
  if (colors.pathLightPost === undefined) {
    return;
  }
  const baseY = WALK_PATH_TOP_Y;
  PATH_LIGHT_XS.forEach((x) => {
    ctx.fillStyle = colors.pathLightPost;
    ctx.fillRect(x, baseY - PATH_LIGHT_HEIGHT, 1, PATH_LIGHT_HEIGHT);
    ctx.fillRect(x - FINE_PIXEL, baseY - PATH_LIGHT_HEIGHT - FINE_PIXEL, 2, FINE_PIXEL);
    if (colors.nightShare <= 0) {
      return;
    }
    // The lamp under the cap, a faint halo, and the pool of light on the path, wider in the middle.
    ctx.fillStyle = PATH_LIGHT_GLOW;
    ctx.globalAlpha = colors.nightShare;
    ctx.fillRect(x, baseY - PATH_LIGHT_HEIGHT, 1, FINE_PIXEL * 2);
    ctx.globalAlpha = colors.nightShare * 0.25;
    ctx.fillRect(x - 1, baseY - PATH_LIGHT_HEIGHT - FINE_PIXEL, 3, 2);
    ctx.globalAlpha = colors.nightShare * 0.2;
    ctx.fillRect(x - 3, baseY, 7, FINE_PIXEL);
    ctx.fillRect(x - 5, baseY + FINE_PIXEL, 11, 3);
    ctx.fillRect(x - 3, baseY + 3 + FINE_PIXEL, 7, FINE_PIXEL);
    ctx.globalAlpha = 1;
  });
}
