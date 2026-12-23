// Where things are in the painting of London from Primrose Hill, in units (see engine/grid.js).

// The meadow counts as one level floor that ends on this row.
export const HORIZON = 165;

const SHEET_TOP = 78;
const UNIT = 2.4;
// Turns a place on the painted sheet, as a picture viewer shows it, into units.
export const toUnits = ([x, y]) => ({ x: x / UNIT, y: (y - SHEET_TOP) / UNIT });

// The lamps along the paths: the glass and the foot.
export const LAMPS = [
  { glass: [552, 551], foot: 600 },
  { glass: [633, 577], foot: 637 },
  { glass: [873, 554], foot: 605 },
  { glass: [1257, 583], foot: 656 },
  { glass: [1502, 589], foot: 665 },
].map(({ glass, foot }) => ({ ...toUnits(glass), foot: toUnits([0, foot]).y }));

// What shines over the city at night. Red lights warn the planes on the tops of the highest towers.
export const TOWER_LIGHTS = [
  [329, 304],
  [644, 321],
  [1162, 287],
  [111, 361],
].map(toUnits);
export const BT_TOWER = { ...toUnits([1162, 326]), half: 4 };
// The wheel: the middle of its ring and its radius.
export const EYE_WHEEL = { ...toUnits([1221, 397]), radius: 11.4 };
