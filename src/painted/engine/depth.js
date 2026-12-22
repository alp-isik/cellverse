// How far each part of a view moves when the camera goes all the way to one side, in units. Far parts move a little,
// near parts a lot: that is what the eye reads as depth. The sky, the sun and the moon stand still.
// The camera stands still by default: a picture that moves with the mouse made people feel sick. It is there for a
// slow drift, and for the travel from one place to the next.

const SIDEWAYS = { clouds: 2, mountains: 3, farShore: 7, bottom: 31, front: 46 };
// The water and the ground are one flat plane, from the far shore to the bottom of the screen. On a plane the shift
// grows evenly from row to row. What stands on it takes the shift of the row under its feet, so it never slides.
const BOTTOM_ROW = 360;
const DRIFT = { reach: 0.6, seconds: 96 };

export const MOST_SIDEWAYS = SIDEWAYS.front;

// The shifts for a camera that looks at x, from -1 (left) to 1, in whole pixels. Rows are in units: the far shore of the
// view is at the top of its water.
export function getShifts(x, unit, { water }) {
  const perRow = (SIDEWAYS.bottom - SIDEWAYS.farShore) / (BOTTOM_ROW - water.top);
  const move = (amount) => Math.round(-x * amount * unit) + 0;
  return {
    clouds: move(SIDEWAYS.clouds),
    mountains: move(SIDEWAYS.mountains),
    farShore: move(SIDEWAYS.farShore),
    front: move(SIDEWAYS.front),
    getRow: (row) => move(SIDEWAYS.farShore + perRow * (row - water.top)),
  };
}

// Where a slow drift looks at a time in seconds: from the middle to one side, back, and to the other side.
export function getDrift(seconds) {
  return DRIFT.reach * Math.sin((seconds / DRIFT.seconds) * 2 * Math.PI);
}
