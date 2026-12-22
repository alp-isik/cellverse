// Where the painted skyline of a city stands on the horizon of the sky view.

import { WIDTH } from "../../engine/grid.js";

// How wide a strip is, in units.
const STRIP_WIDTH = 360;
// The title of the page stands left of this column.
const TITLE_END = 116;
// On an upright screen the title covers more than the left half, so the landmark stands so far right of its middle.
const BESIDE_TITLE = 33;
// Farther right, an upright screen would lose the noon sun.
const MOST_FOCUS = 390;
// - focus: where in the strip stands what everybody knows of the city, from 0 to 1. It comes near the middle of the picture,
//   because an upright screen shows only that part.
// - hasWater: if open water, about 300 m wide or more, lies between the city and the place that the strip is seen from: the
//   Hudson or Lake Michigan, but only a field before Berlin.
// - width: for a flat city, that would be too low to know.
// - tower: a landmark in its own light, from the evening until an hour of the night. at, from and to (its column and the
//   heights where the light begins and ends) and halfWidth (at its foot) are shares of the width of the strip.
const CITIES = {
  bangkok: { focus: 0.6, hasWater: false },
  beijing: { focus: 0.12, hasWater: false },
  berlin: { focus: 0.85, hasWater: false },
  "buenos-aires": { focus: 0.3, hasWater: true },
  chicago: { focus: 0.5, hasWater: true },
  delhi: { focus: 0.72, hasWater: true, width: 480 },
  dubai: { focus: 0.36, hasWater: false },
  jakarta: { focus: 0.68, hasWater: true },
  johannesburg: { focus: 0.76, hasWater: false },
  lima: { focus: 0.4, hasWater: false },
  "los-angeles": { focus: 0.5, hasWater: false },
  "mexico-city": { focus: 0.3, hasWater: false },
  moscow: { focus: 0.68, hasWater: false },
  "new-york": { focus: 0.81, hasWater: true },
  // The Eiffel Tower is golden until 23:45.
  paris: {
    focus: 0.49,
    hasWater: false,
    tower: {
      at: 0.488,
      from: 0.01,
      to: 0.141,
      halfWidth: 0.024,
      color: [1.0, 0.72, 0.3],
      until: 23.75,
    },
  },
  "sao-paulo": { focus: 0.5, hasWater: false },
  shanghai: { focus: 0.62, hasWater: false },
  sydney: { focus: 0.76, hasWater: true },
  // The Tokyo Tower is orange until midnight.
  tokyo: {
    focus: 0.3,
    hasWater: true,
    tower: {
      at: 0.2842,
      from: 0.024,
      to: 0.0957,
      halfWidth: 0.012,
      color: [1.0, 0.48, 0.2],
      until: 24,
    },
  },
};

// Gives { left, width, focus, hasWater, tower } for the id of a skyline, in units. focus: the column that an upright screen
// shows in its middle. hasWater is undefined for a city that is not in the list: then the water of the place counts. tower is
// undefined for most.
export function getCityPlace(id) {
  const { focus = 0.5, width = STRIP_WIDTH, hasWater, tower } = CITIES[id] ?? {};
  const left = Math.max(TITLE_END, WIDTH / 2 - focus * width);
  const landmark = left + focus * width;
  return { left, width, focus: Math.min(MOST_FOCUS, landmark - BESIDE_TITLE), hasWater, tower };
}

// A tower that went dark in the night stays dark until the next evening, so its light counts only after this hour.
const NOON = 12;

// The light of a tower at an hour of the day, for the graphics card: { uTower, uTowerColor }.
export function getTowerLight({ left, width, tower }, clock) {
  const isOn = tower !== undefined && clock > NOON && clock < tower.until;
  if (!isOn) {
    return { uTower: [0, 1, 0, 1], uTowerColor: [0, 0, 0] };
  }
  const { at, halfWidth, from, to, color } = tower;
  return {
    uTower: [left + at * width, halfWidth * width, from * width, to * width],
    uTowerColor: color,
  };
}
