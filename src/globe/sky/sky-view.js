// From where to look, so that something in the sky stands beside the Earth: up on the right, halfway from the edge of the Earth to the
// corner of its room. The view always looks at the middle of the Earth, so we stand nearly on the other side of it.
import { VIEW_DEGREES } from "../seat.js";
import { DEGREES, toHalfTurn } from "../sphere.js";

// point: the place on the Earth that has it straight overhead. size: { height, seat } of the window (seat.js), in pixels.
// Gives { latitude, longitude, distance }, with the whole Earth in the window.
export function getSkyView(point, { height, seat }, distance) {
  // How far the window lies before the eye, in pixels.
  const depth = height / 2 / Math.tan((VIEW_DEGREES / 2) * DEGREES);
  const earth = depth * Math.tan(Math.asin(1 / distance));
  const corner = { x: seat.roomWidth - seat.x, y: seat.y };
  const share = (1 + earth / Math.hypot(corner.x, corner.y)) / 2;

  // The way to it as seen by the eye: right, up and ahead, together 1 long.
  const [x, y] = [corner.x * share, corner.y * share];
  const long = Math.hypot(x, y, depth);
  const [right, up, ahead] = [x / long, y / long, depth / long];

  // The eye looks so far to the north that the point gets its own latitude.
  const north = Math.sin(point.latitude * DEGREES);
  const look = Math.asin(north / Math.hypot(up, ahead)) - Math.atan2(up, ahead);
  const level = ahead * Math.cos(look) - up * Math.sin(look);
  const aside = Math.atan2(right, level);
  return {
    latitude: -look / DEGREES,
    longitude: toHalfTurn(point.longitude + aside / DEGREES + 180),
    distance,
  };
}
