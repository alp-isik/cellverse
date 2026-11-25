// The path along the front of each season, where the people walk (see people.js). Each season gives
// its own look: a dirt path in spring and autumn, a wooden boardwalk on the summer sand, and trodden
// snow in winter. The path goes on into the joins, and fades out with its side, like the grass.
// It is about 2 m wide, so it is 4.5 steps from its far edge to its near edge (see sizes.js).

import { FINE_PIXEL, WIDTH, ctx, toFinePixel, worldOffsetX } from "./canvas.js";
import { pseudoRandom } from "./math.js";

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
  const look = { fill: colors.walkPath, edge: colors.walkPathEdge, mark: colors.walkPathMark, hasPlanks };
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

// Puddles on a dirt path in the rain: flat ovals of water that show the grey sky, at fixed places,
// away from the edges of the season. Only a season with puddle colors has them (spring and autumn).
const PUDDLE_COUNT = 7;

export function drawPuddles(colors) {
  if (colors.puddle === undefined) {
    return;
  }
  for (let i = 0; i < PUDDLE_COUNT; i++) {
    const x = toFinePixel(24 + i * 42 + pseudoRandom(i, 83) * 20);
    const y = toFinePixel(176.5 + pseudoRandom(i, 84) * 1.5);
    const width = toFinePixel(3 + pseudoRandom(i, 85) * 3);
    // An oval: a full middle row, and a shorter row above and below it.
    ctx.fillStyle = colors.puddle;
    ctx.fillRect(x + FINE_PIXEL, y - FINE_PIXEL, width - 2 * FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, y, width, FINE_PIXEL);
    ctx.fillRect(x + FINE_PIXEL, y + FINE_PIXEL, width - 2 * FINE_PIXEL, FINE_PIXEL);
    // A light streak, where the sky shows in the water.
    ctx.fillStyle = colors.puddleShine;
    ctx.fillRect(x + toFinePixel(width * 0.3), y, toFinePixel(width * 0.3), FINE_PIXEL);
  }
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
