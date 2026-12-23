// The math of the Globe view: where a point of the Earth shows on the screen and back, and where the
// sun stands overhead. The globe is seen from far away (an orthographic view): the screen shows the
// half of the Earth that faces the viewer, as a disc.
// A view is { centerLatitude, centerLongitude, radius, centerX, centerY }: the point of the Earth in
// the middle of the disc, and the size and place of the disc on the canvas, in canvas pixels.

import { easeInOut, toRadians, wrap } from "../../core/math.js";

const DEGREES_PER_RADIAN = 180 / Math.PI;
// How far from the middle of the ball a point is, as a share of the radius. Up to HOLD.full, a turn keeps the held point
// under the pointer. Near the edge that would make the globe race, so from there it fades into a turn at an even speed.
const HOLD = { full: 0.6, gone: 0.9 };
// Next to a pole, one step of the pointer could turn the globe half around: a turn is never faster than this many times
// the even speed.
const MOST_TIMES_FASTER = 4;
// On the way nearer, the point under the pointer stays there up to this share of the radius.
const ZOOM_HOLD_SHARE = 0.985;

// A longitude from -180 up to 180.
export function wrapLongitude(longitude) {
  return wrap(longitude + 180, 360) - 180;
}

// A place in the north stands this many degrees above the middle of the ball, so the view reaches from its land to the equator.
const NORTH_ABOVE_MIDDLE_DEGREES = 35;
// South of the equator the view goes down with the place only this share of the way: more, and the ice of Antarctica fills it.
const SOUTH_SHARE = 0.5;

// The latitude in the middle of the view that shows a place: below a place in the north, above one in the south, and the
// equator between them.
export function getViewLatitude(placeLatitude) {
  if (placeLatitude < 0) {
    return placeLatitude * SOUTH_SHARE;
  }
  return Math.max(0, placeLatitude - NORTH_ABOVE_MIDDLE_DEGREES);
}

// The point where the sun stands straight overhead. Its latitude is the declination of the day. The
// Earth turns 15 degrees each hour, so at the place's solar noon the sun is over the place's longitude,
// and an hour later 15 degrees further west.
export function getSunPoint(placeLongitude, hour, solarNoon, declination) {
  return {
    latitude: declination,
    longitude: wrapLongitude(placeLongitude - 15 * (hour - solarNoon)),
  };
}

// The longitude in the middle of the view. The camera stays still against the sun: the middle of the
// view stays degreesFromSun east of the sun point. The sun point moves 15 degrees west each hour, so
// the view turns with it, once each day of page time, and the land moves east under a still line
// between day and night.
export function getViewLongitude(sunPoint, degreesFromSun) {
  return wrapLongitude(sunPoint.longitude + degreesFromSun);
}

// How high the sun stands at a point of the Earth, as the sine of its height: 1 with the sun overhead,
// 0 on the line between day and night, -1 at midnight under the sun point.
export function getSunShare(latitude, longitude, sunPoint) {
  const latitudeAngle = toRadians(latitude);
  const sunLatitudeAngle = toRadians(sunPoint.latitude);
  return (
    Math.sin(latitudeAngle) * Math.sin(sunLatitudeAngle) +
    Math.cos(latitudeAngle) *
      Math.cos(sunLatitudeAngle) *
      Math.cos(toRadians(longitude - sunPoint.longitude))
  );
}

// Where a point of the Earth shows on the canvas: { x, y, isFront, toViewer }. isFront is false for a point on
// the far side of the Earth, which the viewer cannot see. toViewer is how much the ground there faces the viewer: 1 in the
// middle, 0 at the edge.
export function projectToScreen(latitude, longitude, view) {
  const latitudeAngle = toRadians(latitude);
  const longitudeAngle = toRadians(longitude - view.centerLongitude);
  const centerAngle = toRadians(view.centerLatitude);
  const right = Math.cos(latitudeAngle) * Math.sin(longitudeAngle);
  const up =
    Math.cos(centerAngle) * Math.sin(latitudeAngle) -
    Math.sin(centerAngle) * Math.cos(latitudeAngle) * Math.cos(longitudeAngle);
  const toViewer =
    Math.sin(centerAngle) * Math.sin(latitudeAngle) +
    Math.cos(centerAngle) * Math.cos(latitudeAngle) * Math.cos(longitudeAngle);
  return {
    x: view.centerX + view.radius * right,
    y: view.centerY - view.radius * up,
    isFront: toViewer > 0,
    toViewer,
  };
}

// The point of the Earth under a canvas pixel: { latitude, longitude, latitudeSine, latitudeCosine,
// toViewer }, or null off the disc. The longitude is counted from the middle of the view, so a turn of
// the globe only adds to it. toViewer is how much the surface there faces the viewer: 1 in the middle,
// 0 at the edge.
export function unprojectFromCenter(x, y, view) {
  const right = (x - view.centerX) / view.radius;
  const up = (view.centerY - y) / view.radius;
  const squaredDistance = right * right + up * up;
  if (squaredDistance > 1) {
    return null;
  }
  const toViewer = Math.sqrt(1 - squaredDistance);
  const centerAngle = toRadians(view.centerLatitude);
  const latitudeSine = up * Math.cos(centerAngle) + toViewer * Math.sin(centerAngle);
  const longitude = Math.atan2(
    right,
    toViewer * Math.cos(centerAngle) - up * Math.sin(centerAngle),
  );
  return {
    latitude: Math.asin(latitudeSine) * DEGREES_PER_RADIAN,
    longitude: longitude * DEGREES_PER_RADIAN,
    latitudeSine,
    // The cosine of a latitude is never below 0. The max keeps a rounding error out of the root.
    latitudeCosine: Math.sqrt(Math.max(0, 1 - latitudeSine * latitudeSine)),
    toViewer,
  };
}

// The turn, in degrees { east, north }, that brings a point of the Earth under a canvas pixel. The north stays up, so near a
// pole there is not always one: then it comes as near as it can. null when the pixel is off the disc.
function getTurnTo(point, { x, y }, view) {
  const right = (x - view.centerX) / view.radius;
  const up = (view.centerY - y) / view.radius;
  const squaredDistance = right * right + up * up;
  if (squaredDistance > 1) {
    return null;
  }
  const toViewer = Math.sqrt(1 - squaredDistance);
  // The sine of the latitude is up * cos(center) + toViewer * sin(center) (see unprojectFromCenter), which is
  // reach * sin(center + lift). So the center comes from an arcsine, and there are 2 of them: the nearer one counts.
  const reach = Math.hypot(up, toViewer);
  const lift = Math.atan2(up, toViewer);
  const sine = Math.min(1, Math.max(-1, Math.sin(toRadians(point.latitude)) / reach));
  const centers = [Math.asin(sine) - lift, Math.PI - Math.asin(sine) - lift]
    .map((center) => wrapLongitude(center * DEGREES_PER_RADIAN))
    .sort((a, b) => Math.abs(a - view.centerLatitude) - Math.abs(b - view.centerLatitude));
  const centerLatitude = Math.min(90, Math.max(-90, centers[0]));
  const centerAngle = toRadians(centerLatitude);
  const longitude = Math.atan2(
    right,
    toViewer * Math.cos(centerAngle) - up * Math.sin(centerAngle),
  );
  return {
    // The longitude of the point counts from the middle of the view.
    east: wrapLongitude(point.longitude - longitude * DEGREES_PER_RADIAN),
    north: centerLatitude - view.centerLatitude,
  };
}

function getShareFromMiddle({ x, y }, view) {
  return Math.hypot(x - view.centerX, y - view.centerY) / view.radius;
}

// How much a turn holds on to the point, from 1 to 0.
function getHold(share) {
  return 1 - easeInOut(Math.min(1, Math.max(0, (share - HOLD.full) / (HOLD.gone - HOLD.full))));
}

// The turn of the view, in degrees { east, north }, for a drag between 2 canvas pixels: the land follows the pointer.
export function getDragTurn(from, to, view) {
  const degreesPerPixel = DEGREES_PER_RADIAN / view.radius;
  const even = {
    east: (from.x - to.x) * degreesPerPixel,
    north: (to.y - from.y) * degreesPerPixel,
  };
  const hold = getHold(Math.max(getShareFromMiddle(from, view), getShareFromMiddle(to, view)));
  if (hold === 0) {
    return even;
  }
  const exact = getTurnTo(unprojectFromCenter(from.x, from.y, view), to, view);
  const most = MOST_TIMES_FASTER * Math.hypot(even.east, even.north);
  const slower = Math.min(1, most / Math.max(most, Math.hypot(exact.east, exact.north)));
  return {
    east: even.east + (exact.east * slower - even.east) * hold,
    north: even.north + (exact.north * slower - even.north) * hold,
  };
}

// The turn that goes with a zoom from the view to one with another radius: the point under the pointer stays there. On the
// way out, a point near the edge lets go, because the ball gets smaller than its distance.
export function getZoomTurn(pointer, view, newRadius) {
  const newView = { ...view, radius: newRadius };
  const share = getShareFromMiddle(pointer, view);
  const isNearer = newRadius > view.radius;
  const hold = isNearer
    ? Number(share < ZOOM_HOLD_SHARE)
    : getHold(getShareFromMiddle(pointer, newView));
  if (hold === 0) {
    return { east: 0, north: 0 };
  }
  const point = unprojectFromCenter(pointer.x, pointer.y, view);
  const { east, north } = getTurnTo(point, pointer, newView);
  return { east: east * hold, north: north * hold };
}

// The point of the Earth under each canvas pixel of the disc, worked out once per view: a spin of the
// globe only adds to the longitude, so the table stays the same while the globe turns.
// pixels: the index of each pixel in the canvas; latitudes and longitudes (from the middle of the
// view): its point, with the sine and cosine of the latitude for getSunShare; toViewer: how much the
// surface faces the viewer, 1 in the middle, 0 at the edge.
// With a blockSize of 2, the table has one point for each block of 2 x 2 pixels, 4 times faster, and
// pixels holds the top left pixel of each block. The blocks start on even pixels, and the canvas has
// an even width and height, so a block never crosses its edge.
export function makeViewTable(view, canvasWidth, canvasHeight, blockSize = 1) {
  const top = toBlockStart(Math.max(0, Math.floor(view.centerY - view.radius)), blockSize);
  const bottom = Math.min(canvasHeight - 1, Math.ceil(view.centerY + view.radius));
  const left = toBlockStart(Math.max(0, Math.floor(view.centerX - view.radius)), blockSize);
  const right = Math.min(canvasWidth - 1, Math.ceil(view.centerX + view.radius));
  // Room for the whole square around the disc. The disc fills about 79% of it.
  const room =
    (Math.floor((bottom - top) / blockSize) + 1) * (Math.floor((right - left) / blockSize) + 1);
  const pixels = new Int32Array(room);
  const latitudes = new Float32Array(room);
  const latitudeSines = new Float32Array(room);
  const latitudeCosines = new Float32Array(room);
  const longitudes = new Float32Array(room);
  const toViewer = new Float32Array(room);
  let count = 0;
  for (let y = top; y <= bottom; y += blockSize) {
    for (let x = left; x <= right; x += blockSize) {
      // The middle of the pixel or the block.
      const point = unprojectFromCenter(x + blockSize / 2, y + blockSize / 2, view);
      if (point === null) {
        continue;
      }
      pixels[count] = y * canvasWidth + x;
      latitudes[count] = point.latitude;
      latitudeSines[count] = point.latitudeSine;
      latitudeCosines[count] = point.latitudeCosine;
      longitudes[count] = point.longitude;
      toViewer[count] = point.toViewer;
      count++;
    }
  }
  return {
    blockSize,
    pixels: pixels.subarray(0, count),
    latitudes: latitudes.subarray(0, count),
    latitudeSines: latitudeSines.subarray(0, count),
    latitudeCosines: latitudeCosines.subarray(0, count),
    longitudes: longitudes.subarray(0, count),
    toViewer: toViewer.subarray(0, count),
  };
}

// The first pixel of the block that holds this pixel.
function toBlockStart(pixel, blockSize) {
  return Math.floor(pixel / blockSize) * blockSize;
}
