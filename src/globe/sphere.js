// A place on the Earth as a point on a ball of size 1: y is north, and z is where 0° east looks at you.
export const DEGREES = Math.PI / 180;
export const EARTH_KM = 6371;

export function toSpherePoint(latitude, longitude) {
  const north = latitude * DEGREES;
  const east = longitude * DEGREES;
  return [Math.cos(north) * Math.sin(east), Math.sin(north), Math.cos(north) * Math.cos(east)];
}

export function toPlace([x, y, z]) {
  const height = y / Math.hypot(x, y, z);
  return {
    latitude: Math.asin(Math.min(1, Math.max(-1, height))) / DEGREES,
    longitude: Math.atan2(x, z) / DEGREES,
  };
}

// Any number of degrees as one from -180 to 180.
export function toHalfTurn(degrees) {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

// The place in a list that is nearest to one: { index, km }. points: x, y and z of each place, one after the other. isAsked: gets an
// index, and says if that place counts.
// When none counts, km is half the way around the Earth.
export function findNearest(points, { latitude, longitude }, isAsked = () => true) {
  const [x, y, z] = toSpherePoint(latitude, longitude);
  let index = 0;
  // The straight line through the ball, squared. The angle from its cosine would be up to 2 km wrong for two places side by side.
  let least = Infinity;
  for (let i = 0; i < points.length; i += 3) {
    const away = (points[i] - x) ** 2 + (points[i + 1] - y) ** 2 + (points[i + 2] - z) ** 2;
    if (away < least && isAsked(i / 3)) {
      least = away;
      index = i / 3;
    }
  }
  return { index, km: 2 * Math.asin(Math.min(1, Math.sqrt(least) / 2)) * EARTH_KM };
}

// The points of a list of places, as findNearest and the graphics card want them.
export function toPoints(places) {
  const points = new Float32Array(places.length * 3);
  places.forEach(({ latitude, longitude }, i) =>
    points.set(toSpherePoint(latitude, longitude), i * 3),
  );
  return points;
}

export function joinPoints(a, b) {
  const points = new Float32Array(a.length + b.length);
  points.set(a);
  points.set(b, a.length);
  return points;
}
