// Animals and people of a view that are painted sprites and stand on its level floor: each one as big as its place makes
// it, with a shadow on the ground, and with its feet in the grass or in shallow water.

import { getDepth, getFloorAway } from "./floor.js";
import { MODE } from "./kinds.js";

const ADULT_METERS = 1.74;
// At size 1, a sprite is as big as next to an adult of so many units.
const ADULT_UNITS = 60;

// eye: how high we stand over the floor, in meters. lean: how far a shadow falls to the side for each unit that the
// thing is away from the sun.
export function makeStanding(stage, { horizon, eye, lean = 0.05 }) {
  const getFar = (foot) => getDepth(getFloorAway(foot, horizon));
  // How many units a meter is at a row.
  const getMeter = (foot) => (foot - horizon) / eye;
  const getSize = (foot) => (getMeter(foot) * ADULT_METERS) / ADULT_UNITS;

  // side: 1 as painted, -1 to the other side. up: how many units over the ground. wade: how much of it the grass or the
  // water hides, from 0 to 1. nearer: a bit of depth, for what stands just before something.
  function draw(piece, { x, foot, side = 1, up = 0, alpha = 1, wade = 0, nearer = 0 }, now) {
    const { hour, sun } = now;
    const size = getSize(foot);
    const far = getFar(foot) - nearer;
    const look = { piece, x, size, side };
    const { units } = stage.pieces[piece];
    if (hour.shadow > 0) {
      stage.add({
        ...look,
        foot,
        far: getFar(foot + units * size * 0.2) - nearer,
        order: far,
        mode: MODE.shadow,
        alpha: 0.34 * hour.shadow * alpha,
        stretch: -0.2,
        lean: (x - sun.x) * lean,
      });
    }
    // The grass closes over the feet: they stand a bit deeper in it.
    const sunk =
      wade > 0 ? { mode: MODE.wade, snow: wade, foot: foot + 0.4 * wade * units * size } : { foot };
    stage.add({ ...look, ...sunk, foot: sunk.foot - up, far, alpha });
  }

  return { draw, getFar, getMeter, getSize };
}
