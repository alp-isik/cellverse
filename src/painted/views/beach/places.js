// The level floor of the beach: the row of the horizon, how high our eyes are over the sand, in meters, and how far each place is
// from the water.

export const HORIZON = 207.5;
export const EYE = 2.4;

// For some rows, the columns where the shore counts 1.1 (always water), 0, -1 and -2 (only a big wave comes that far): read from
// the mask of the painting, that the shader of the waves uses too.
const SHORE_VALUES = [1.1, 0, -1, -2];
const SHORE = [
  { foot: 224, columns: [420, 458, 492, 510] },
  { foot: 232, columns: [407, 448, 488, 515] },
  { foot: 240, columns: [366, 425, 480, 532] },
  { foot: 256, columns: [303, 372, 458, 540] },
  { foot: 272, columns: [265, 354, 431, 544] },
  { foot: 290, columns: [211, 342, 439, 543] },
  { foot: 315, columns: [158, 288, 452, 573] },
  { foot: 355, columns: [35, 269, 446, 620] },
];

// How far out at sea a place is, over 0, or up the sand, under 0: in the measure of getWaterEdge in shaders/surf.js.
export function getShore(x, foot) {
  let i = 1;
  while (i < SHORE.length - 1 && SHORE[i].foot < foot) {
    i += 1;
  }
  const [above, under] = [SHORE[i - 1], SHORE[i]];
  const share = Math.min(1, Math.max(0, (foot - above.foot) / (under.foot - above.foot)));
  const columns = above.columns.map((column, k) => column + (under.columns[k] - column) * share);
  let k = 1;
  while (k < columns.length - 1 && columns[k] < x) {
    k += 1;
  }
  const along = (x - columns[k - 1]) / (columns[k] - columns[k - 1]);
  return SHORE_VALUES[k - 1] + (SHORE_VALUES[k] - SHORE_VALUES[k - 1]) * along;
}
