// How far each dot is from every dot that is more important, on a ball of size 1. When dots are drawn only while this gap is large
// enough on the screen, they never lie on each other, and none of them comes and goes twice on the way in.

// More than any two places on the ball are apart.
const ALONE = 9;

// points: x, y and z of each dot. isFirst: 1 for a dot that is more important than all with a 0. In each of the two groups, the next
// dot is always the one with the most room around it.
export function getGaps(points, isFirst) {
  const count = isFirst.length;
  const gaps = new Float32Array(count).fill(ALONE);
  const left = new Set(gaps.keys());
  while (left.size > 0) {
    let next = -1;
    for (const i of left) {
      const isBetter =
        next === -1 ||
        isFirst[i] > isFirst[next] ||
        (isFirst[i] === isFirst[next] && gaps[i] > gaps[next]);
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

// How far each dot is from the nearest one that is drawn, when only gaps larger than leastGap are. Gives getRoom(index, leastGap).
export function createRooms(points, gaps) {
  const byGap = [...gaps.keys()].sort((a, b) => gaps[b] - gaps[a]);
  // For each dot: the others that become its nearest one, in the order in which they come.
  const steps = Array.from(gaps, (_, i) => {
    const [x, y, z] = points.subarray(i * 3, i * 3 + 3);
    let nearest = ALONE;
    const found = [];
    for (const j of byGap) {
      const away = Math.hypot(points[j * 3] - x, points[j * 3 + 1] - y, points[j * 3 + 2] - z);
      if (j !== i && away < nearest) {
        nearest = away;
        found.push({ gap: gaps[j], away });
      }
    }
    return found.reverse();
  });
  return (index, leastGap) => steps[index].find(({ gap }) => gap > leastGap)?.away ?? ALONE;
}
