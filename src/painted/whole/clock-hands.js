// The hands of a painted clock on a tower: they show the real time of the place.

// The angles of the 2 hands at an hour of the day, in radians from the 12: { hours, minutes }.
export function getHands(clock) {
  const minutes = (clock % 1) * 2 * Math.PI;
  return { hours: ((clock % 12) / 12) * 2 * Math.PI, minutes };
}

// x, y: the middle of the dial. half, high: how far it reaches to the side and up. wide: how thick the hands are, 1 for a dial of
// 5 units.
export function drawHands(stage, { x, y, half, high = half, wide = 1 }, { clock, color, far }) {
  const drawHand = (angle, long, width) => {
    const way = { x: Math.sin(angle) * half, y: -Math.cos(angle) * high };
    const from = { x: x - 0.18 * way.x, y: y - 0.18 * way.y };
    const to = { x: x + long * way.x, y: y + long * way.y };
    stage.addLine(from, to, { width: width * wide, color, far });
  };
  const hands = getHands(clock);
  drawHand(hands.hours, 0.56, 0.95);
  drawHand(hands.minutes, 0.88, 0.62);
}
