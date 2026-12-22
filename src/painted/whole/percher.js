// A bird that sits, looks around, and flies to its next place: some beats of its wings, then a glide.

import { clamp, getNoise, getRandom, step } from "../engine/math.js";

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
    // It never sits like a stone: it bows, looks up, and now and then makes a small hop.
    const nods = 0.05 * Math.sin(time * 1.3) + 0.16 * step(getNoise(time / 2.1, 63), 0.62, 0.74);
    const hop = getRandom(Math.floor(time / 11), 64) > 0.6 ? clamp(1 - (time % 11) / 0.35) : 0;
    const up = 3 * from.size * Math.sin(hop * Math.PI);
    const place = { x: from.x, foot: from.y - up, far: from.far, size: from.size };
    stage.add({ piece: sits, ...place, side, turn: nods * side });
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
