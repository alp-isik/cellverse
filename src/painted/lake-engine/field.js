// The near land as a field of numbers. "still" is what does not move. Each frame the actors (people, animals, a boat)
// are drawn on a copy of it. The next frame puts back only the boxes they stood in, so a frame costs little.

import { FAMILY, LAYER, getFamily, getLayer, withFamily } from "./numbers.js";

export function makeField(grid, groundEdge) {
  const { stride, height, margin, getIndex } = grid;
  const still = new Uint16Array(stride * height);
  const now = new Uint16Array(stride * height);
  // The row of the foot of what stands at each pixel, in units: 0 for water and open air, groundEdge for the ground. An
  // actor is only drawn over what stands behind it, so a boat on the water stays behind the bank.
  const depth = new Uint16Array(stride * height);
  let drawn = [];
  let restored = [];
  let isAll = true;

  // Call this after a change of still.
  function renew() {
    now.set(still);
    drawn = [];
    isAll = true;
  }

  function begin() {
    restored = drawn;
    drawn = [];
    for (const box of restored) {
      for (let y = box.y; y < box.y + box.height; y++) {
        const from = y * stride + box.x;
        now.set(still.subarray(from, from + box.width), from);
      }
    }
  }

  // An actor will draw in this box, in pixels of the picture.
  function mark(left, top, width, boxHeight) {
    const x = Math.max(0, Math.floor(left) + margin);
    const y = Math.max(0, Math.floor(top));
    const right = Math.min(stride, Math.ceil(left + width) + margin);
    const bottom = Math.min(height, Math.ceil(top + boxHeight));
    if (right <= x || bottom <= y) {
      return false;
    }
    drawn.push({ x, y, width: right - x, height: bottom - y });
    return true;
  }

  // One pixel of an actor whose foot is on a row (in units).
  function put(x, y, number, foot) {
    if (!isInside(x, y)) {
      return;
    }
    const i = getIndex(x, y);
    if (depth[i] <= foot) {
      now[i] = number;
    }
  }

  // A shadow lies only on the ground: it changes the family of what is there.
  function shade(x, y, family) {
    if (!isInside(x, y)) {
      return;
    }
    const i = getIndex(x, y);
    const number = now[i];
    if (number === 0 || depth[i] !== groundEdge || getLayer(number) === LAYER.water) {
      return;
    }
    const old = getFamily(number);
    if (old === FAMILY.plain || (old === FAMILY.shadow && family === FAMILY.contact)) {
      now[i] = withFamily(number, family);
    }
  }

  // The boxes that the screen has to read again.
  function takeBoxes() {
    if (isAll) {
      isAll = false;
      return [{ x: 0, y: 0, width: stride, height }];
    }
    return [...restored, ...drawn];
  }

  const isInside = (x, y) => x >= -margin && x < stride - margin && y >= 0 && y < height;
  const read = (x, y) => (isInside(x, y) ? now[getIndex(x, y)] : 0);
  const isWater = (x, y) => getLayer(read(x, y)) === LAYER.water;
  return { still, now, depth, renew, begin, mark, put, shade, takeBoxes, read, isWater };
}
