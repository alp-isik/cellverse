// The grid of the picture. Places in a view are in units: the picture is always 640 x 360 units. "pixel" has 1 pixel
// for a unit, "fine" has 2, so fine is 1280 x 720 pixels, cut from the same painted sheets.

import { MOST_SIDEWAYS } from "./depth.js";

export const WIDTH = 640;
export const HEIGHT = 360;
export const QUALITIES = { fine: 2, pixel: 1 };

export function makeGrid(quality) {
  const unit = QUALITIES[quality];
  // Room past both edges: a part that moves over an edge is written there, so no drawing code watches the edges.
  const margin = (MOST_SIDEWAYS + 18) * unit;
  const width = WIDTH * unit;
  const height = HEIGHT * unit;
  const stride = width + 2 * margin;
  return {
    quality,
    unit,
    margin,
    width,
    height,
    stride,
    getIndex: (x, y) => y * stride + x + margin,
  };
}
