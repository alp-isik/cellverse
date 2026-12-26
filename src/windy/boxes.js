// Which boxes of the Earth to ask Windy about. The boxes lie on a fixed grid, the same as in windy/worker.js: 8 by 8 at zoom 4, and with
// each step twice as many each way.
import { toHalfTurn } from "../globe/sphere.js";

const LEAST_ZOOM = 4;
const MOST_ZOOM = 18;
const PARTS = 8;
export const MOST_BOXES = 8;

// The path of the box that holds a place.
export function getBox(zoom, { latitude, longitude }) {
  const count = PARTS * 2 ** (zoom - LEAST_ZOOM);
  const row = Math.min(count - 1, Math.floor(((latitude + 90) / 180) * count));
  const column = Math.floor(((toHalfTurn(longitude) + 180) / 360) * count);
  return `/clusters/${zoom}/${row}/${column}`;
}

// The smallest boxes that still cover all these places with 8 of them, the ones with the most places first. When even the largest boxes
// are more, the ones with few places stay out.
export function chooseBoxes(places) {
  for (let zoom = MOST_ZOOM; zoom >= LEAST_ZOOM; zoom--) {
    const counts = new Map();
    for (const place of places) {
      const box = getBox(zoom, place);
      counts.set(box, (counts.get(box) ?? 0) + 1);
    }
    if (counts.size <= MOST_BOXES || zoom === LEAST_ZOOM) {
      const boxes = [...counts].sort(([, a], [, b]) => b - a).map(([box]) => box);
      return boxes.slice(0, MOST_BOXES);
    }
  }
  return [];
}
