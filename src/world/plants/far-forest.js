// The forest on the far shore, and the round bushes it is made of. A scene draws it as models, and a join
// as one strip.

import { pseudoRandom } from "../../core/math.js";
import {
  FINE_PIXEL,
  HORIZON_Y,
  PIXELS_PER_STEP,
  WIDTH,
  ctx,
  toFinePixel,
} from "../drawing/canvas.js";
import { makeModel } from "../drawing/models.js";
import { drawCircle } from "../drawing/shapes.js";

// The far forest's tree tops are 2 to SHORE_TREE_MAX_RADIUS steps big. drawTreeline puts them up to
// that far past fromX and toX, so a top can reach 2 * SHORE_TREE_MAX_RADIUS past them.
const SHORE_TREE_MAX_RADIUS = 4;
export const SHORE_OVERHANG = 2 * SHORE_TREE_MAX_RADIUS;
const SHORE_GROUND_Y = HORIZON_Y - 1;

// A forest on the far shore of a lake, along the horizon. Far trees are small. A slim shore of
// 2 rows under them fills the gaps between the round tops, like the beach of the island in summer,
// but in shoreColor. The rows reach SHORE_OVERHANG past fromX and toX, so no tree top hangs over
// the water where the forest ends. The bottom row is at HORIZON_Y - 1, like the island's sand.
export function drawShoreForest(colorSets, shoreColor, fromX = 0, toX = WIDTH) {
  drawTreeline(() => SHORE_GROUND_Y, 2, SHORE_TREE_MAX_RADIUS, colorSets, fromX, toX);
  drawShoreLine(shoreColor, fromX, toX);
}

// The slim shore under the far forest (see drawShoreForest).
export function drawShoreLine(shoreColor, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = shoreColor;
  ctx.fillRect(fromX - SHORE_OVERHANG, SHORE_GROUND_Y - 1, toX - fromX + 2 * SHORE_OVERHANG, 2);
}

// The far forest of a season's own scene as models, one for each tree top, on the far layer.
// The joins draw their own far forest with drawShoreForest. After the models, draw drawShoreLine.
// getColorSets(colors) gives the color sets from the season's colors. colorSetCount is how many.
export function makeShoreForestModels(getColorSets, colorSetCount) {
  const spots = getTreelineSpots(
    () => SHORE_GROUND_Y,
    2,
    SHORE_TREE_MAX_RADIUS,
    colorSetCount,
    0,
    WIDTH,
  );
  return spots.map((spot, i) => {
    const box = {
      left: spot.x - spot.radius,
      top: spot.groundY - 2 * spot.radius,
      width: 2 * spot.radius,
      height: 2 * spot.radius,
    };
    const drawTop = (colors) =>
      drawBush(spot.x, spot.groundY, spot.radius, getColorSets(colors)[spot.colorIndex]);
    return makeModel(`far tree ${i + 1}`, box, drawTop, "far");
  });
}

// A small round bush, like the trees but simpler: a dark ball, a lighter ball moved to the
// top left, and light dabs on top. bushColors are 3 shades, dark first.
// The dabs use pseudoRandom, so they stay in place between frames.
export function drawBush(centerX, groundY, radius, bushColors) {
  const centerY = groundY - radius;
  const shift = toFinePixel(radius * 0.3);

  ctx.fillStyle = bushColors[0];
  drawCircle(centerX, centerY, radius);
  ctx.fillStyle = bushColors[1];
  drawCircle(centerX - shift, centerY - shift, Math.max(1, Math.round(radius * 0.65)));

  ctx.fillStyle = bushColors[2];
  const dabCount = radius * 2 * PIXELS_PER_STEP;
  for (let i = 0; i < dabCount; i++) {
    const dx = (pseudoRandom(centerX + i, centerY) - 0.75) * radius;
    const dy = (pseudoRandom(centerX, centerY + i) - 0.75) * radius;
    ctx.fillRect(toFinePixel(centerX + dx), toFinePixel(centerY + dy), 2 * FINE_PIXEL, FINE_PIXEL);
  }
}

// A row of round tree tops that touch each other, like a forest seen from far away.
// getGroundY(x) gives the ground line under the trees. The tops are minRadius to maxRadius big.
// colorSets is a list of bush colors (3 shades each, dark first). Each top picks one at random.
// The bottoms of the tops leave gaps, so draw the ground over them after this.
// fromX and toX limit the row to a part of the width.
function drawTreeline(getGroundY, minRadius, maxRadius, colorSets, fromX = 0, toX = WIDTH) {
  const spots = getTreelineSpots(getGroundY, minRadius, maxRadius, colorSets.length, fromX, toX);
  spots.forEach((spot) => {
    drawBush(spot.x, spot.groundY, spot.radius, colorSets[spot.colorIndex]);
  });
}

// Where the tops of a tree line go: { x, groundY, radius, colorIndex } for each top, left to right.
// colorIndex picks one of colorSetCount color sets.
function getTreelineSpots(getGroundY, minRadius, maxRadius, colorSetCount, fromX, toX) {
  const spots = [];
  let x = fromX - maxRadius;
  let index = 0;
  while (x < toX + maxRadius) {
    // pseudoRandom keeps the size and color of each top the same in every frame.
    const radius = Math.round(minRadius + pseudoRandom(index, 7) * (maxRadius - minRadius));
    const colorIndex = Math.floor(pseudoRandom(index, 3) * colorSetCount);
    spots.push({ x, groundY: getGroundY(x), radius, colorIndex });
    x += Math.round(radius * 1.2);
    index++;
  }
  return spots;
}
