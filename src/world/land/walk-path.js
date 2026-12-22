// The path along the front of each season, where the people walk (see people.js). Each season gives
// its own look: a dirt path in spring and autumn, a wooden boardwalk on the summer sand, and trodden
// snow in winter. The path goes on into the joins, and fades out with its side, like the grass.
// It is about 2 m wide, so it is 4.5 steps from its far edge to its near edge (see sizes.js).

import { pseudoRandom } from "../../core/math.js";
import { FINE_PIXEL, WIDTH, ctx, toFinePixel, worldOffsetX } from "../drawing/canvas.js";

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
