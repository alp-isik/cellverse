// How far each dot is from every dot that is more important, on a ball of size 1. When dots are drawn only while this gap is large
// enough on the screen, they never lie on each other, and none of them comes and goes twice on the way in.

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

  let next = ranks.indexOf(Math.max(...ranks));
  for (let i = 0; i < inFront.length; i += 3) {
    next = place(inFront[i], inFront[i + 1], inFront[i + 2]);
  }
  while (next !== -1) {
    isPlaced[next] = 1;
    next = place(points[next * 3], points[next * 3 + 1], points[next * 3 + 2]);
  }
  return squares.map(Math.sqrt);
}
