// Which names of places show on the globe: the most important first, as many as there is room for. Two names never touch.
const ROOM_PIXELS = 14;
// Between the point of a place and its name.
export const GAP_PIXELS = 8;
const LINE_PIXELS = 20;

function touches(a, b) {
  return (
    a.left < b.right + ROOM_PIXELS &&
    b.left < a.right + ROOM_PIXELS &&
    a.top < b.bottom &&
    b.top < a.bottom
  );
}

// spots: { index, x, y, width } in pixels of the window, the most important first. taken: boxes where no name may lie.
export function chooseNames(spots, most, taken) {
  const boxes = [...taken];
  const chosen = [];
  for (const spot of spots) {
    if (chosen.length === most) {
      break;
    }
    const box = {
      left: spot.x - 3,
      right: spot.x + GAP_PIXELS + spot.width,
      top: spot.y - LINE_PIXELS / 2,
      bottom: spot.y + LINE_PIXELS / 2,
    };
    if (!boxes.some((other) => touches(box, other))) {
      boxes.push(box);
      chosen.push(spot);
    }
  }
  return chosen;
}
