// Where things are in the painting of Aker Brygge, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/oslo/place.js";

// The promenade, the steps and the water count as one level floor, 4.2 m under us, that ends on this row.
export const HORIZON = 175.8;
const EYE_METERS = 4.2;
// How many units a meter is on the floor at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The lamp poles: the 2 heads, and the row of the foot.
export const POLES = [
  {
    heads: [
      [190, 318],
      [191, 343],
    ].map(toUnits),
    foot: toRow(580),
    size: 1,
  },
  {
    heads: [
      [315, 396],
      [316, 413],
    ].map(toUnits),
    foot: toRow(557),
    size: 0.62,
  },
  {
    heads: [
      [366, 421],
      [367, 434],
    ].map(toUnits),
    foot: toRow(545),
    size: 0.42,
  },
  {
    heads: [
      [393, 440],
      [394, 450],
    ].map(toUnits),
    foot: toRow(541),
    size: 0.32,
  },
];
// The glass room of the lighthouse.
export const LANTERN = { ...toUnits([451, 388]), foot: toRow(534) };
// The 3 blank dials: the City Hall and 2 sides of the clock tower. foot: the row where the thing stands.
export const DIALS = [
  { ...toUnits([611.6, 399]), half: 4, high: 3.9, wide: 0.72, away: 46 },
  { ...toUnits([654.6, 458.6]), half: 3.1, high: 3.9, wide: 0.66, away: 9.1 },
  { ...toUnits([675.8, 458.6]), half: 3.2, high: 3.9, wide: 0.66, away: 9.1 },
];
// Where the light of the far lamps lies on the water: the columns, and the row.
export const FAR_LIGHTS = [500, 568, 636, 1040, 1100, 1148, 1196, 1244, 1292, 1340, 1388, 1436].map(
  (x) => x / 2.4,
);
export const FAR_ROW = toRow(531);
// Where a gull can rest: the place for its feet, and the row where the thing stands.
export const PERCHES = [
  { ...toUnits([756, 626]), foot: toRow(672) },
  { ...toUnits([1313, 624]), foot: toRow(665) },
  { ...toUnits([1019, 658]), foot: toRow(668) },
  { ...toUnits([740, 551]), foot: toRow(609) },
  { ...toUnits([1171, 656]), foot: toRow(667) },
];
