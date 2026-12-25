// How a file of the sharp land is built (see tools/build-land.py): 512 rows of land, a gap of 16 rows, and 256 rows of city lights.
export const LAND_CUTS = [
  { top: 0, rows: 512 },
  { top: 528, rows: 256 },
];
