// Where the names of the cities stand on the globe (see globe-city-buttons.js). All places are in CSS pixels of the page. A
// name begins this far from its point, and is about this big (see .globe-city-name in globe.css).
const GAP = 11;
const LETTER_WIDTH = 8.5;
const PADDING = 7;
const HEIGHT = 17;
// So near to a name, the point of another city counts as covered.
const POINT_ROOM = 5;
// It is better to cover any number of points than to run over the edge of the ball or the window.
const OVER_THE_EDGE = 100;

// spot: { x, y }, the point of the city. isLeft: its name stands on the left of it.
export function getNameBox({ x, y }, name, isLeft) {
  const width = name.length * LETTER_WIDTH + PADDING;
  const left = isLeft ? x - GAP - width : x + GAP;
  return { left, right: left + width, top: y - HEIGHT / 2, bottom: y + HEIGHT / 2 };
}

export function isOverlap(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

// How many of these points a name covers. own: the point of the name itself.
export function countCovered(box, points, own) {
  return points.filter(
    (point) =>
      point !== own &&
      point.x > box.left - POINT_ROOM &&
      point.x < box.right + POINT_ROOM &&
      point.y > box.top - POINT_ROOM &&
      point.y < box.bottom + POINT_ROOM,
  ).length;
}

// How many cities stand beside a point, from it to the far end of its name, so near that their name could meet this one.
function countBeside(spot, far, points) {
  const [left, right] = far < spot.x ? [far - POINT_ROOM, spot.x] : [spot.x, far + POINT_ROOM];
  return points.filter(({ x, y }) => x > left && x < right && Math.abs(y - spot.y) < HEIGHT).length;
}

// True when the name goes to the left of its point. It stays on its side until the other one is better: inside the ball, and
// then with fewer other cities on it, so London and Paris have room for both names. points: the ones of all cities that show.
// ball: { x, y, radius }, with x in the middle of the window.
export function isNameLeft({ spot, name, isLeft }, points, ball) {
  const getFaults = (toLeft) => {
    const box = getNameBox(spot, name, toLeft);
    const far = toLeft ? box.left : box.right;
    const isOver =
      Math.hypot(far - ball.x, spot.y - ball.y) > ball.radius || Math.abs(far - ball.x) > ball.x;
    return countBeside(spot, far, points) + (isOver ? OVER_THE_EDGE : 0);
  };
  return getFaults(!isLeft) < getFaults(isLeft) ? !isLeft : isLeft;
}
