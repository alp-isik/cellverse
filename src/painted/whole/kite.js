// A kite on its string: it climbs, dances in the real wind, and comes down again.

import { getNoise } from "../engine/math.js";

const STRING = { width: 0.42, color: [0.96, 0.95, 0.9], alpha: 0.8 };
const STEPS = 10;

// hand: where the string is held. up: how far the kite has climbed, from 0 to 1. pieces: the pictures of its tail, in
// turns. cross: how far its middle is from its foot at size 1.
export function drawKite(
  stage,
  { hand, far, up, size, pieces, cross },
  { time, windSide = 1, getWind },
) {
  const wind = getWind(hand.x);
  const dance = { x: getNoise(time / 3.1, 6) - 0.5, y: getNoise(time / 2.3, 9) - 0.5 };
  const kite = {
    x: hand.x + windSide * ((26 + 48 * Math.min(1, wind * 1.4) + 34 * dance.x) * up + 4),
    y: hand.y - (118 + 22 * dance.y - 26 * Math.max(0, 0.3 - wind)) * up - 4,
  };
  // The string hangs in a bow.
  const at = (i) => {
    const t = i / STEPS;
    return {
      x: hand.x + (kite.x - hand.x) * t,
      y: hand.y + (kite.y - hand.y) * t + 16 * up * t * (1 - t),
    };
  };
  for (let i = 0; i < STEPS; i++) {
    stage.addLine(at(i), at(i + 1), { ...STRING, far });
  }
  const lean = windSide * (0.35 + 0.5 * dance.x);
  // The string holds it in the middle of its cross, over the end of its tail.
  stage.add({
    piece: pieces[Math.floor(time * 2.6) % pieces.length],
    x: kite.x - Math.sin(lean) * cross * size,
    foot: kite.y + Math.cos(lean) * cross * size,
    far,
    size,
    side: windSide,
    turn: lean,
  });
}
