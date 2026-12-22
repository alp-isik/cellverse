// A small group of birds that crosses the picture: each one with its own beat, its own place in the group and its own bobbing.

import { getNoise, getRandom } from "../engine/math.js";
import { WIDTH } from "../engine/grid.js";

// Room past both edges, in units.
const SPARE = 40;

// beat: the pictures of one wing beat, painted on their way to the right. count: how many birds. y: the row of the group. speed: in
// units a second. beats: how many wing beats a second. rests: from 0 to 1, how often a bird glides with its wings level (the
// 2nd picture) for a moment. hang: how far the wings of the 3rd picture hang under the body, in units at size 1. rises: how many units it goes up or down on the way.
export function drawFlyby(
  stage,
  {
    beat,
    hang,
    count,
    y,
    speed,
    beats,
    size,
    far,
    rests = 0,
    rises = 0,
    spread = 16,
    isLeft = false,
  },
  { seconds, seed, time },
) {
  const way = -SPARE + speed * seconds;
  for (let i = 0; i < count; i++) {
    const own = seed * 7 + i;
    const along = way - spread * i * (0.7 + 0.6 * getRandom(own, 1));
    if (along < -SPARE || along > WIDTH + SPARE) {
      continue;
    }
    const share = along / WIDTH;
    const getRow = (at) =>
      y + rises * share + spread * 0.9 * (getRandom(own, 2) - 0.5) + 7 * getNoise(at / 2.3, own);
    const row = getRow(time);
    const turn = Math.max(-0.3, Math.min(0.3, (getRow(time + 0.2) - row) / (0.2 * speed)));
    const isGliding = getNoise(time / 1.3, own + 50) < rests;
    // The wings go down fast and come up slower.
    const phase = (time * beats * (0.94 + 0.12 * getRandom(own, 3)) + getRandom(own, 4)) % 1;
    const picture = isGliding ? 1 : Math.floor(phase * beat.length);
    const side = isLeft ? -1 : 1;
    stage.add({
      piece: beat[picture],
      x: isLeft ? WIDTH - along : along,
      foot: row + (picture === 2 ? hang * size : 0),
      far,
      size: size * (0.92 + 0.16 * getRandom(own, 5)),
      side,
      turn: turn * side,
    });
  }
}
