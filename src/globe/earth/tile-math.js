// The sharp parts of the Earth: in which levels they come, which level a view needs, and which parts of it. A part is a square
// picture of 512 pixels. Its column counts from longitude -180 to the east, its row from the north.
import { DEGREES } from "../sphere.js";

export const TILE_PIXELS = 512;

// The maps of NASA have the same number of degrees for each part. zoom: how NASA counts the level.
const makeNasaLevel = (source, zoom) => {
  const degrees = 288 / 2 ** zoom;
  return { source, zoom, columns: 360 / degrees, rows: 180 / degrees, isMercator: false };
};

// The map from Sentinel-2 is a square of the Mercator projection. Four of its small pictures, of the next zoom, are one part.
const makeDeepLevel = (zoom) => ({
  source: "deep",
  zoom,
  columns: 2 ** zoom,
  rows: 2 ** zoom,
  isMercator: true,
});

// From the coarsest to the finest.
export const GROUND_LEVELS = [
  ...[4, 5, 6].map((zoom) => makeNasaLevel("land", zoom)),
  ...[7, 8, 9, 10, 11].map(makeDeepLevel),
];

// One pixel of a part may be so many pixels of the screen wide.
const STRETCH = 1.5;

// The place on the map in parts, such as 3.5 for the middle of the fourth column.
export function toMap(level, { latitude, longitude }) {
  const down = level.isMercator
    ? 0.5 - Math.asinh(Math.tan(latitude * DEGREES)) / (2 * Math.PI)
    : (90 - latitude) / 180;
  return { x: ((longitude + 180) / 360) * level.columns, y: down * level.rows };
}

// The degrees from north to south in one pixel of a level.
function getPixelDegrees(level, latitude) {
  return level.isMercator
    ? (360 / level.columns / TILE_PIXELS) * Math.cos(latitude * DEGREES)
    : 180 / level.rows / TILE_PIXELS;
}

// The coarsest level that is sharp for pixels of so many degrees, else the finest one.
export function pickLevel(levels, degreesPerPixel, latitude) {
  return (
    levels.find((level) => getPixelDegrees(level, latitude) <= degreesPerPixel * STRETCH) ??
    levels.at(-1)
  );
}

// The parts of a level under these places, each one once, in the order of the places.
export function findTiles(level, places) {
  const tiles = new Map();
  for (const place of places) {
    const { x, y } = toMap(level, place);
    const column = Math.floor(x) % level.columns;
    const row = Math.floor(y);
    if (row >= 0 && row < level.rows) {
      const key = `${level.source}/${level.zoom}/${row}/${column}`;
      tiles.set(key, tiles.get(key) ?? { key, level, row, column });
    }
  }
  return [...tiles.values()];
}
