// Lists of random points on the ground or in the sky, like stars, flowers or grass blades.

import { withSeededRandom } from "../../core/math.js";
import { WIDTH } from "./canvas.js";

// Random points, for example for stars or flowers. seed gives each list its own fixed row of random
// numbers (see withSeededRandom), so the points do not depend on the order the files load in.
export function makeRandomPoints(count, minY, maxY, seed) {
  return withSeededRandom(seed, () => {
    const points = [];
    for (let i = 0; i < count; i++) {
      points.push({
        x: Math.floor(Math.random() * WIDTH),
        y: Math.floor(minY + Math.random() * (maxY - minY)),
        length: 3 + Math.floor(Math.random() * 6),
      });
    }
    return points;
  });
}

// The points of a season's ground details (like flowers or fallen leaves), for a strip of a join from
// fromX to toX, in the season's own x: the points with an x from 0 up to the strip's width, moved into
// the strip, and only those below the ground edge (getGroundTopY), so none lie on the water.
export function getPointsInStrip(points, fromX, toX, getGroundTopY) {
  const width = toX - fromX;
  return points
    .filter((point) => point.x < width)
    .map((point) => ({ ...point, x: point.x + fromX }))
    .filter((point) => point.y >= getGroundTopY(point.x) + 2);
}
