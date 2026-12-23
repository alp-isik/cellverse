// Turns a place on the painted sheet of a city, as a picture viewer shows it, into units (see engine/grid.js).

const SHEET_TOP = 78;
const UNIT = 2.4;
export const toUnits = ([x, y]) => ({ x: x / UNIT, y: (y - SHEET_TOP) / UNIT });
export const toRow = (y) => toUnits([0, y]).y;
