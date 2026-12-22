// The hands of a painted clock on a tower: they show the real time of the place.

// The angles of the 2 hands at an hour of the day, in radians from the 12: { hours, minutes }.
export function getHands(clock) {
  const minutes = (clock % 1) * 2 * Math.PI;
  return { hours: ((clock % 12) / 12) * 2 * Math.PI, minutes };
}

// x, y: the middle of the dial. half, high: how far it reaches to the side and up. wide: how thick the hands are, 1 for a dial of
// 5 units.
// The ring and the 12 strokes of a clock that has no painted dial: thin metal on the wall.
export function drawRing(stage, { x, y, half, high = half, wide = 1 }, { color, far }) {
  const at = (turn, long) => {
    const angle = 2 * Math.PI * turn;
    return { x: x + Math.sin(angle) * half * long, y: y - Math.cos(angle) * high * long };
  };
  const parts = 28;
  for (let i = 0; i < parts; i++) {
    stage.addLine(at(i / parts, 1), at((i + 1.1) / parts, 1), { width: 0.42 * wide, color, far });
  }
  for (let hour = 0; hour < 12; hour++) {
    const inner = hour % 3 === 0 ? 0.68 : 0.78;
    stage.addLine(at(hour / 12, inner), at(hour / 12, 0.93), { width: 0.5 * wide, color, far });
  }
}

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
