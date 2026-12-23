// The hands of a painted clock on a tower: they show the real time of the place.

// The angles of the 2 hands at an hour of the day, in radians from the 12: { hours, minutes }.
export function getHands(clock) {
  const minutes = (clock % 1) * 2 * Math.PI;
  return { hours: ((clock % 12) / 12) * 2 * Math.PI, minutes };
}

// A thin line of metal. shine: how strong it shines by itself at night, from 0 to 1.
function addMetal(stage, from, to, { width, color, far, shine = 0 }) {
  stage.addLine(from, to, { width, color, far });
  if (shine <= 0) {
    return;
  }
  const count = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 0.6));
  for (let i = 0; i < count; i++) {
    const share = (i + 0.5) / count;
    const place = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
    stage.addGlow({
      ...place,
      radius: 0.9,
      color,
      far: far - 0.001,
      alpha: 0.6 * shine,
      star: 0.5,
    });
  }
}

// The ring and the 12 strokes of a clock that has no painted dial: thin metal on the wall. Each clock: x, y is the middle of
// the dial, half and high say how far it reaches to the side and up, and wide how thick the hands are, 1 for a dial of 5 units.
export function drawRing(stage, { x, y, half, high = half, wide = 1 }, look) {
  const at = (turn, long) => {
    const angle = 2 * Math.PI * turn;
    return { x: x + Math.sin(angle) * half * long, y: y - Math.cos(angle) * high * long };
  };
  const parts = 28;
  for (let i = 0; i < parts; i++) {
    addMetal(stage, at(i / parts, 1), at((i + 1.1) / parts, 1), { ...look, width: 0.42 * wide });
  }
  for (let hour = 0; hour < 12; hour++) {
    const inner = hour % 3 === 0 ? 0.68 : 0.78;
    addMetal(stage, at(hour / 12, inner), at(hour / 12, 0.93), { ...look, width: 0.5 * wide });
  }
}

// A thinner line can fall between 2 pixels, and then the hand is gone.
const THINNEST = 0.44;

export function drawHands(stage, { x, y, half, high = half, wide = 1 }, { clock, ...look }) {
  const drawHand = (angle, long, width) => {
    const way = { x: Math.sin(angle) * half, y: -Math.cos(angle) * high };
    const from = { x: x - 0.18 * way.x, y: y - 0.18 * way.y };
    const to = { x: x + long * way.x, y: y + long * way.y };
    addMetal(stage, from, to, { ...look, width: Math.max(THINNEST, width * wide) });
  };
  const hands = getHands(clock);
  drawHand(hands.hours, 0.56, 0.95);
  drawHand(hands.minutes, 0.88, 0.62);
}
