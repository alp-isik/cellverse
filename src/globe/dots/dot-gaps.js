// How far each dot is from every dot that is more important, on a ball of size 1. A dot gets its size from this gap (dot-size.js), so
// they never lie on each other, and each one only grows on the way in.

// More than any two places on the ball are apart.
const ALONE = 9;

// A crowd of dots is kept in small cells of space. A power of two, so a place at the edge of a cell never falls in the wrong one.
const CELL = 1 / 32;
// More cells than the ball is wide, and one more to each side.
const CELLS = 128;
const toCell = (value) => Math.floor((value + 2) / CELL);
const toKey = (x, y, z) => (x * CELLS + y) * CELLS + z;

// The dots that others give way to. More of them can come at any time.
export function createCrowd(points = []) {
  const all = [];
  // By cell: where the points of its dots start in all, in the order they came.
  const cells = new Map();

  function add(more) {
    for (let i = 0; i < more.length; i += 3) {
      const key = toKey(toCell(more[i]), toCell(more[i + 1]), toCell(more[i + 2]));
      if (!cells.has(key)) {
        cells.set(key, []);
      }
      cells.get(key).push(all.length);
      all.push(more[i], more[i + 1], more[i + 2]);
    }
  }
  add(points);

  const getSquare = (at, x, y, z) =>
    (x - all[at]) ** 2 + (y - all[at + 1]) ** 2 + (z - all[at + 2]) ** 2;

  // Of the dots in the cells around a place, and only of the first ones in all.
  function getLeastAround(x, y, z, end) {
    const [cellX, cellY, cellZ] = [toCell(x), toCell(y), toCell(z)];
    let least = ALONE ** 2;
    for (let i = cellX - 1; i <= cellX + 1; i++) {
      for (let j = cellY - 1; j <= cellY + 1; j++) {
        for (let k = cellZ - 1; k <= cellZ + 1; k++) {
          for (const at of cells.get(toKey(i, j, k)) ?? []) {
            if (at >= end) {
              break;
            }
            least = Math.min(least, getSquare(at, x, y, z));
          }
        }
      }
    }
    return least;
  }

  function getLeastOfAll(x, y, z, end) {
    let least = ALONE ** 2;
    for (let at = 0; at < end; at += 3) {
      least = Math.min(least, getSquare(at, x, y, z));
    }
    return least;
  }

  return {
    add,
    // The dots that are here now, without the ones that come later. Gives the way from a place to the nearest of them, squared.
    now() {
      const end = all.length;
      return (x, y, z) => {
        const least = getLeastAround(x, y, z, end);
        // A dot outside of the cells around is farther away than one cell. Few dots stand so alone.
        return least <= CELL ** 2 ? least : getLeastOfAll(x, y, z, end);
      };
    },
  };
}

// points: x, y and z of each dot. ranks: a dot with a higher number is more important. Of those with the same number, the next dot is
// always the one with the most room around it. inFront: what now() of a crowd gave. All of these dots give way to that crowd.
//
// The work grows with the square of the count. So the ways stay squared until the end, and one round does both: the new gaps and the
// next dot.
export function getGaps(points, ranks, inFront = createCrowd().now()) {
  const squares = new Float32Array(ranks.length);
  for (let i = 0; i < squares.length; i++) {
    squares[i] = inFront(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);
  }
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

  // A place so far away takes no room from any dot, and gives the first one.
  let next = place(ALONE, ALONE, ALONE);
  while (next !== -1) {
    isPlaced[next] = 1;
    next = place(points[next * 3], points[next * 3 + 1], points[next * 3 + 2]);
  }
  return squares.map(Math.sqrt);
}

// How far each dot is from the nearest one of a few others.
export function getWays(points, others) {
  const ways = new Float32Array(points.length / 3).fill(ALONE);
  for (let i = 0; i < ways.length; i++) {
    const [x, y, z] = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
    let least = ALONE ** 2;
    for (let other = 0; other < others.length; other += 3) {
      const away =
        (x - others[other]) ** 2 + (y - others[other + 1]) ** 2 + (z - others[other + 2]) ** 2;
      least = Math.min(least, away);
    }
    ways[i] = Math.sqrt(least);
  }
  return ways;
}
