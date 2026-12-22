// Animals and people of a view that are painted sprites and stand on its level floor: each one as big as its place makes
// it, with a shadow on the ground or a mirror image in the water, and with its feet in the grass.

import { getDepth, getFloorAway } from "./floor.js";
import { MODE } from "./kinds.js";

const ADULT_METERS = 1.74;
// At size 1, a sprite is as big as next to an adult of so many units.
const ADULT_UNITS = 60;

// eye: how high we stand over the floor, in meters. lean: how far a shadow falls to the side for each unit that the
// thing is away from the sun. grass: how much of somebody on a way the grass hides, from 0 to 1.
export function makeStanding(stage, { horizon, eye, lean = 0.05, grass = 0 }) {
  const getFar = (foot) => getDepth(getFloorAway(foot, horizon));
  // How many units a meter is at a row.
  const getMeter = (foot) => (foot - horizon) / eye;
  const getSize = (foot) => (getMeter(foot) * ADULT_METERS) / ADULT_UNITS;

  // side: 1 as painted, -1 to the other side. up: how many units over the ground. wade: how much of it the grass
  // hides, from 0 to 1, and swim: how much the water hides. nearer: a bit of depth, for what stands just before something.
  function draw(
    piece,
    { x, foot, side = 1, up = 0, alpha = 1, wade = 0, swim = 0, nearer = 0 },
    now,
  ) {
    const { hour, sun } = now;
    const size = getSize(foot);
    const far = getFar(foot) - nearer;
    const look = { piece, x, size, side };
    const { units } = stage.pieces[piece];
    const tall = units * size;
    if (swim > 0) {
      // Water has no shadow on it, but a mirror image.
      const lies = { far: getFar(foot + tall) - nearer, order: far, mode: MODE.mirror };
      stage.add({ ...look, ...lies, foot: foot - swim * tall, stretch: -1, alpha: 0.4 * alpha });
    } else if (hour.shadow > 0) {
      stage.add({
        ...look,
        foot,
        far: getFar(foot + tall * 0.2) - nearer,
        order: far,
        mode: MODE.shadow,
        alpha: 0.34 * hour.shadow * alpha,
        stretch: -0.2,
        lean: (x - sun.x) * lean,
      });
    }
    // Grass and water close over the feet: they stand a bit deeper in it.
    const isIn = wade > 0 || swim > 0;
    const sunk = isIn
      ? {
          mode: MODE.wade,
          snow: swim > 0 ? 1 + swim : wade,
          foot: foot + (0.6 * wade + swim) * tall,
        }
      : { foot };
    stage.add({ ...look, ...sunk, foot: sunk.foot - up, far, alpha });
  }

  // Somebody on a way (see makeFloorWay in strolls.js). pieces: the pictures of the walk. steps: how many meters each one
  // lasts. nearer: how many rows nearer to us than the way. turned: -1 for one that is painted with its face to the left.
  function drawOnWay(way, meters, look, now) {
    const { pieces, steps, isBack = false, nearer = 0, turned = 1, up = 0 } = look;
    const { x, foot, side } = way.at(meters);
    const piece = pieces[Math.floor(meters / steps) % pieces.length];
    const ownSide = side * turned * (isBack ? -1 : 1);
    draw(piece, { x, foot: foot + nearer, side: ownSide, wade: grass, up }, now);
  }

  return { draw, drawOnWay, getFar, getMeter, getSize };
}
