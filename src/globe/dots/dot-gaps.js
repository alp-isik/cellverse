// How far each dot is from every dot that is more important, on a ball of size 1. When dots are drawn only while this gap is large
// enough on the screen, they never lie on each other, and none of them comes and goes twice on the way in.

// More than any two places on the ball are apart.
const ALONE = 9;

// points: x, y and z of each dot. ranks: a dot with a higher number is more important. Of those with the same number, the next dot is
// always the one with the most room around it.
export function getGaps(points, ranks) {
  const count = ranks.length;
  const gaps = new Float32Array(count).fill(ALONE);
  const left = new Set(gaps.keys());
  while (left.size > 0) {
    let next = -1;
    for (const i of left) {
      const isBetter =
        next === -1 || ranks[i] > ranks[next] || (ranks[i] === ranks[next] && gaps[i] > gaps[next]);
      if (isBetter) {
        next = i;
      }
    }
    left.delete(next);
    const [x, y, z] = points.subarray(next * 3, next * 3 + 3);
    for (const i of left) {
      const away = Math.hypot(points[i * 3] - x, points[i * 3 + 1] - y, points[i * 3 + 2] - z);
      gaps[i] = Math.min(gaps[i], away);
    }
  }
  return gaps;
}

// The gaps of a second list of dots, that gives way to every dot of the first one.
export function getGapsBehind(first, points, ranks) {
  const joined = new Float32Array(first.length + points.length);
  joined.set(first);
  joined.set(points, first.length);
  const count = first.length / 3;
  const most = Math.max(...ranks) + 1;
  return getGaps(joined, [...new Array(count).fill(most), ...ranks]).subarray(count);
}
