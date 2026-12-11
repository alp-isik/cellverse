// The math of the Globe view: where a point of the Earth shows on the screen and back, and where the
// sun stands overhead. The globe is seen from far away (an orthographic view): the screen shows the
// half of the Earth that faces the viewer, as a disc.
// A view is { centerLatitude, centerLongitude, radius, centerX, centerY }: the point of the Earth in
// the middle of the disc, and the size and place of the disc on the canvas, in canvas pixels.

import { toRadians, wrap } from "../drawing/math.js";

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

// Where a point of the Earth shows on the canvas: { x, y, isFront }. isFront is false for a point on
// the far side of the Earth, which the viewer cannot see.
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
  };
}

// The point of the Earth under a canvas pixel: { latitude, longitude, toViewer }, or null off the disc.
// The longitude is counted from the middle of the view, so a turn of the globe only adds to it.
// toViewer is how much the surface there faces the viewer: 1 in the middle, 0 at the edge.
export function unprojectFromCenter(x, y, view) {
  const right = (x - view.centerX) / view.radius;
  const up = (view.centerY - y) / view.radius;
  const squaredDistance = right * right + up * up;
  if (squaredDistance > 1) {
    return null;
  }
  const toViewer = Math.sqrt(1 - squaredDistance);
  const centerAngle = toRadians(view.centerLatitude);
  const latitude = Math.asin(up * Math.cos(centerAngle) + toViewer * Math.sin(centerAngle));
  const longitude = Math.atan2(
    right,
    toViewer * Math.cos(centerAngle) - up * Math.sin(centerAngle),
  );
  return {
    latitude: latitude * DEGREES_PER_RADIAN,
    longitude: longitude * DEGREES_PER_RADIAN,
    toViewer,
  };
}

// The point of the Earth under each canvas pixel of the disc, worked out once per view: a spin of the
// globe only adds to the longitude, so the table stays the same while the globe turns.
// pixels: the index of each pixel in the canvas; latitudes and longitudes (from the middle of the
// view): its point, with the sine and cosine of the latitude for getSunShare; toViewer: how much the
// surface faces the viewer, 1 in the middle, 0 at the edge.
export function makeViewTable(view, canvasWidth, canvasHeight) {
  const top = Math.max(0, Math.floor(view.centerY - view.radius));
  const bottom = Math.min(canvasHeight - 1, Math.ceil(view.centerY + view.radius));
  const left = Math.max(0, Math.floor(view.centerX - view.radius));
  const right = Math.min(canvasWidth - 1, Math.ceil(view.centerX + view.radius));
  // Room for the whole square around the disc. The disc fills about 79% of it.
  const room = (bottom - top + 1) * (right - left + 1);
  const pixels = new Int32Array(room);
  const latitudes = new Float32Array(room);
  const latitudeSines = new Float32Array(room);
  const latitudeCosines = new Float32Array(room);
  const longitudes = new Float32Array(room);
  const toViewer = new Float32Array(room);
  let count = 0;
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      // The middle of the pixel.
      const point = unprojectFromCenter(x + 0.5, y + 0.5, view);
      if (point === null) {
        continue;
      }
      pixels[count] = y * canvasWidth + x;
      latitudes[count] = point.latitude;
      latitudeSines[count] = Math.sin(toRadians(point.latitude));
      latitudeCosines[count] = Math.cos(toRadians(point.latitude));
      longitudes[count] = point.longitude;
      toViewer[count] = point.toViewer;
      count++;
    }
  }
  return {
    pixels: pixels.subarray(0, count),
    latitudes: latitudes.subarray(0, count),
    latitudeSines: latitudeSines.subarray(0, count),
    latitudeCosines: latitudeCosines.subarray(0, count),
    longitudes: longitudes.subarray(0, count),
    toViewer: toViewer.subarray(0, count),
  };
}
