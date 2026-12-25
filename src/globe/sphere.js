// A place on the Earth as a point on a ball of size 1: y is north, and z is where 0° east looks at you.
const DEGREES = Math.PI / 180;

export function toSpherePoint(latitude, longitude) {
  const north = latitude * DEGREES;
  const east = longitude * DEGREES;
  return [Math.cos(north) * Math.sin(east), Math.sin(north), Math.cos(north) * Math.cos(east)];
}
