// How far each dot is from every dot that is more important, on a ball of size 1. A dot gets its size from this gap (dot-size.js), so
// they never lie on each other, and each one only grows on the way in.

// More than any two places on the ball are apart.
const ALONE = 9;

// points: x, y and z of each dot. ranks: a dot with a higher number is more important. Of those with the same number, the next dot is
// always the one with the most room around it. inFront: the points of other dots, that all of these give way to.
//
// The work grows with the square of the count. So the ways stay squared until the end, and one round does both: the new gaps and the
// next dot.
export function getGaps(points, ranks, inFront = []) {
  const squares = new Float32Array(ranks.length).fill(ALONE ** 2);
  const isPlaced = new Uint8Array(ranks.length);

  // Keeps the others away from the dot at x, y and z. Gives the dot that comes after it, or -1 after the last one.
  function place(x, y, z) {
    let next = -1;
    for (let i = 0; i < ranks.length; i++) {
      if (isPlaced[i] === 1) {
        continue;
      }
      const away =
        (points[i * 3] - x) ** 2 + (points[i * 3 + 1] - y) ** 2 + (points[i * 3 + 2] - z) ** 2;
      squares[i] = Math.min(squares[i], away);
      const isBetter =
        next === -1 ||
        ranks[i] > ranks[next] ||
        (ranks[i] === ranks[next] && squares[i] > squares[next]);
      if (isBetter) {
        next = i;
      }
    }
    return next;
  }

  // The others only push the dots away, so no next dot is looked for before the last one of them: there are thousands.
  const last = inFront.length - 3;
  squares.set(getSquares(points, inFront.slice(0, Math.max(0, last))));
  let next =
    last < 0
      ? ranks.indexOf(Math.max(...ranks))
      : place(inFront[last], inFront[last + 1], inFront[last + 2]);
  while (next !== -1) {
    isPlaced[next] = 1;
    next = place(points[next * 3], points[next * 3 + 1], points[next * 3 + 2]);
  }
  return squares.map(Math.sqrt);
}

// The way of each dot to the nearest one of some others, squared.
function getSquares(points, others) {
  const squares = new Float32Array(points.length / 3).fill(ALONE ** 2);
  for (let i = 0; i < squares.length; i++) {
    const [x, y, z] = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
    let least = ALONE ** 2;
    for (let other = 0; other < others.length; other += 3) {
      const away =
        (x - others[other]) ** 2 + (y - others[other + 1]) ** 2 + (z - others[other + 2]) ** 2;
      if (away < least) {
        least = away;
      }
    }
    squares[i] = least;
  }
  return squares;
}

// How far each dot is from the nearest one of some others.
export const getWays = (points, others) => getSquares(points, others).map(Math.sqrt);
