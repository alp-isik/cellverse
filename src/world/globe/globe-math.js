// The math of the Globe view: where a point of the Earth shows on the screen and back, and where the
// sun stands overhead. The globe is seen from far away (an orthographic view): the screen shows the
// half of the Earth that faces the viewer, as a disc.
// A view is { centerLatitude, centerLongitude, radius, centerX, centerY }: the point of the Earth in
// the middle of the disc, and the size and place of the disc on the canvas, in canvas pixels.

import { toRadians, wrap } from "../../core/math.js";

const DEGREES_PER_RADIAN = 180 / Math.PI;

// A longitude from -180 up to 180.
export function wrapLongitude(longitude) {
  return wrap(longitude + 180, 360) - 180;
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
