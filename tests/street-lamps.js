// What cannot be true about the lamps of a painted street. The list of a street is in tools/painted/lights/<view>.json: the shape
// of its roadway, the column where the street ends far away (vanish), and each lamp with its column, the row of its foot, its size
// and the side of its arm.

// How much the rows of lamps may differ from a straight one.
const MOST_OFF = 0.15;

export function isInside([x, y], shape) {
  let inside = false;
  shape.forEach(([x1, y1], i) => {
    const [x2, y2] = shape[(i + 1) % shape.length];
    if (y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) {
      inside = !inside;
    }
  });
  return inside;
}

export function findWrongLamps({ road, vanish, lamps }) {
  const wrong = [];
  for (const { x, foot } of lamps) {
    if (isInside([x, foot], road)) {
      wrong.push(`The lamp at ${x} stands on the roadway.`);
    }
  }
  // In a straight row, a lamp that is half as big is also half as far from the end of the street.
  for (const isLeft of [true, false]) {
    const row = lamps.filter(({ x }) => x < vanish === isLeft);
    const reach = row.map(({ x, size }) => Math.abs(x - vanish) / size);
    const mean = reach.reduce((sum, value) => sum + value, 0) / row.length;
    row.forEach(({ x }, i) => {
      if (Math.abs(reach[i] / mean - 1) > MOST_OFF) {
        wrong.push(`The lamp at ${x} has the wrong size for its place.`);
      }
    });
    const byDistance = [...row].sort((a, b) => b.foot - a.foot);
    byDistance.slice(1).forEach(({ x, size }, i) => {
      if (size >= byDistance[i].size) {
        wrong.push(`The lamp at ${x} is farther away, and not smaller.`);
      }
    });
  }
  return wrong;
}
