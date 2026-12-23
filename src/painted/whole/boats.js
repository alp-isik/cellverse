// Boats on a sea that is seen from above. A trip goes over the floor of the view (see floor.js), so a boat gets smaller
// on its way out. The boat is painted in 5 directions, and the wake comes from the graphics card (shaders/sea.js).

import { clamp } from "../engine/math.js";
import { getDepth, toPicture } from "./floor.js";

const STEP = 45;
// How many degrees before and after the middle between 2 pictures the one goes over into the other.
const SOFT = 9;
const LONGEST_WAKE = 2.6;

// The place on a smooth line through some places. share goes from 0 to 1.
function getPlace(places, share) {
  const at = Math.min(0.9999, Math.max(0, share)) * (places.length - 1);
  const i = Math.floor(at);
  const t = at - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map(
    (step) => places[Math.min(places.length - 1, Math.max(0, i + step))],
  );
  const curve = (key) =>
    0.5 *
    (2 * b[key] +
      (c[key] - a[key]) * t +
      (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key]) * t * t +
      (3 * b[key] - a[key] - 3 * c[key] + d[key]) * t * t * t);
  return { across: curve("across"), away: Math.exp(curve("logAway")) };
}

export function makeTrip(points) {
  return points.map(({ across, away }) => ({ across, logAway: Math.log(away) }));
}

// The painted pictures of a boat that points to an angle: one, or 2 while it turns from the one into the other.
export function getBoatPictures(degrees) {
  const before = Math.min(3, Math.floor(degrees / STEP));
  const turned = clamp((degrees - (before + 0.5) * STEP + SOFT) / (2 * SOFT));
  // The next picture comes pixel by pixel on top of the old one, and then the old one goes.
  return [
    { angle: before * STEP, shown: clamp(2 - 2 * turned) },
    { angle: (before + 1) * STEP, shown: clamp(2 * turned) },
  ].filter(({ shown }) => shown > 0);
}

// name: the start of the names of its pieces. share: how far it is on the trip. size: how wide it would be at a
// distance of 1, as a share of its painted size. speed: from 0 (it lies still) to 1.
// Gives { wake, x, row, far, size }. wake is for the sea: { boat: [across, away, direction, strength], length }.
export function drawBoat(stage, trip, { name, share, size, speed, time, horizon }) {
  const here = getPlace(trip, share);
  const next = getPlace(trip, share + 0.004);
  const direction = Math.atan2(next.across - here.across, next.away - here.away);
  const degrees = (Math.abs(direction) * 180) / Math.PI;
  const { x, row } = toPicture(here, horizon);
  const far = getDepth(here.away);
  getBoatPictures(degrees).forEach(({ angle, shown }, i) => {
    stage.add({
      piece: name + angle,
      x,
      foot: row + (0.5 + 0.7 * Math.sin(time * 1.5)) / here.away,
      far: far - 0.0001 * i,
      size: size / here.away,
      side: direction < 0 ? -1 : 1,
      turn: (0.02 + 0.015 * speed) * Math.sin(time * 1.1),
      shown,
    });
  });
  // Behind the place where it set out there is no wake.
  const start = getPlace(trip, 0);
  const length = Math.hypot(here.across - start.across, here.away - start.away);
  const wake = {
    boat: [here.across, here.away, direction, speed],
    length: Math.max(0.05, Math.min(LONGEST_WAKE, length)),
  };
  return { wake, x, row, far, size: size / here.away };
}
