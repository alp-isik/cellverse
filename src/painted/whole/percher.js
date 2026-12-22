// A bird that sits, looks around, and flies to its next place: some beats of its wings, then a glide.

import { clamp, getRandom } from "../engine/math.js";

// perches: [{ x, y, far, size }]. pieces: [sitting, wings up, wings down]. round: how many seconds from one place to the
// next. speed: in units per second. sag: how far it falls below the straight way.
export function drawPercher(stage, { perches, pieces, round, speed, sag = 16 }, now) {
  const { time, weather } = now;
  const slot = Math.floor(time / round);
  const seconds = time - slot * round;
  const getPerch = (n) => perches[Math.floor(getRandom(n, 61) * perches.length)];
  const [from, to] = [getPerch(slot), getPerch(slot + 1)];
  const [sits, up, down] = pieces;
  const flight = Math.hypot(to.x - from.x, to.y - from.y) / speed;
  const share = clamp(1 - (round - seconds) / Math.max(0.01, flight));
  if (share === 0 || from === to || weather.isStormy) {
    const side = getRandom(Math.floor(time / 7), 62) > 0.5 ? 1 : -1;
    stage.add({ piece: sits, x: from.x, foot: from.y, far: from.far, size: from.size, side });
    return;
  }
  const between = (name) => from[name] + (to[name] - from[name]) * share;
  const beats = Math.sin(time * 3) > -0.35;
  stage.add({
    piece: beats && Math.floor(time * 9) % 2 === 0 ? up : down,
    x: between("x"),
    foot: between("y") + sag * Math.sin(share * Math.PI) + 6 * between("size"),
    far: between("far"),
    size: between("size"),
    side: to.x > from.x ? 1 : -1,
  });
}
