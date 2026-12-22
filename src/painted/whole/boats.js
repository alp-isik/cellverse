// Boats on a sea that is seen from above. A trip goes over the floor of the view (see floor.js), so a boat gets smaller
// on its way out. The boat is painted in 5 directions, and the wake comes from the graphics card (shaders/sea.js).

import { getDepth, toPicture } from "./floor.js";

const DIRECTIONS = [0, 45, 90, 135, 180];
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

// name: the start of the names of its pieces. share: how far it is on the trip. size: how wide it would be at a
// distance of 1, as a share of its painted size. speed: from 0 (it lies still) to 1.
// Gives { wake, x, row, far, size }. wake is for the sea: { boat: [across, away, direction, strength], length }.
export function drawBoat(stage, trip, { name, share, isBack, size, speed, time, horizon }) {
  const way = isBack ? 1 - share : share;
  const here = getPlace(trip, way);
  const next = getPlace(trip, way + (isBack ? -0.004 : 0.004));
  const direction = Math.atan2(next.across - here.across, next.away - here.away);
  const degrees = (Math.abs(direction) * 180) / Math.PI;
  const nearest = DIRECTIONS.reduce((a, b) =>
    Math.abs(b - degrees) < Math.abs(a - degrees) ? b : a,
  );
  const { x, row } = toPicture(here, horizon);
  const far = getDepth(here.away);
  stage.add({
    piece: name + nearest,
    x,
    foot: row + ((0.5 + 0.7 * Math.sin(time * 1.5)) * 1) / here.away,
    far,
    size: size / here.away,
    side: direction < 0 ? -1 : 1,
    turn: (0.02 + 0.015 * speed) * Math.sin(time * 1.1),
  });
  // Behind the place where it set out there is no wake.
  const start = getPlace(trip, isBack ? 1 : 0);
  const length = Math.hypot(here.across - start.across, here.away - start.away);
  const wake = {
    boat: [here.across, here.away, direction, speed],
    length: Math.max(0.05, Math.min(LONGEST_WAKE, length)),
  };
  return { wake, x, row, far, size: size / here.away };
}
