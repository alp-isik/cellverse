// A big wave that stands up, curls over and falls into white water. It is painted in 6 moments. One comes into the next
// pixel by pixel, while the whole wave runs toward the beach.

import { getRandom } from "../engine/math.js";
import { getDepth, getFloorAway } from "./floor.js";
import { MODE } from "./kinds.js";
import { WAVE_SECONDS } from "./shaders/surf.js";

const DAY_SECONDS = 24 * 3600;
// When each of the 6 moments begins, and when the last one is over, in seconds.
const BEGINS = [0, 2.1, 3.7, 5, 7.3, 8.7, 11];
const BLEND = 0.55;
// The white water arrives in the moment when the next wave of the beach begins to break.
const EARLY = 9.6;
// How often somebody rides one, and when: from the moment it stands up until it falls.
const SURFER_SHARE = 0.17;
const RIDE = { from: 2.9, to: 7.6 };

// Every how many waves a big one comes: more often when the sea is rough.
function isBig(number, roughness) {
  return getRandom(number, 12) < 0.3 + 0.3 * roughness;
}

// It comes in at the left edge of the picture. from and to: its foot and its size at the start and at the end.
// hasSurfer: true when somebody may ride it.
export function drawBigWave(stage, { from, to, horizon, hasSurfer }, { time, weather }) {
  // The same clock as the shader of the waves.
  const seconds = time - Math.floor(time / DAY_SECONDS) * DAY_SECONDS;
  const now = Math.floor((seconds + EARLY) / WAVE_SECONDS);
  for (const number of [now - 1, now]) {
    const age = seconds + EARLY - number * WAVE_SECONDS;
    if (age >= BEGINS[6] || !isBig(number, Math.min(1, weather.wind))) {
      continue;
    }
    const scale = 0.85 + 0.25 * getRandom(number, 13);
    const wave = drawMoments(stage, { from, to, horizon }, age, scale);
    if (hasSurfer && getRandom(number, 14) < SURFER_SHARE) {
      drawSurfer(stage, wave, age);
    }
  }
}

function drawMoments(stage, { from, to, horizon }, age, scale) {
  const share = age / BEGINS[6];
  const foot = from.foot + (to.foot - from.foot) * share;
  const size = (from.size + (to.size - from.size) * share) * scale;
  const far = getDepth(getFloorAway(foot, horizon));
  // The painted wave is this wide and high at its size 1, in units.
  const wave = { width: 183 * size, height: 105 * size, foot, far, size };
  for (let i = 0; i < 6; i++) {
    const comes = (age - BEGINS[i]) / BLEND;
    // The one before stays under the next one until that is whole.
    const goes = (BEGINS[i + 1] + 2 * BLEND - age) / BLEND;
    if (comes <= 0 || goes <= 0) {
      continue;
    }
    const own = (age - BEGINS[i]) / (BEGINS[i + 1] - BEGINS[i]);
    const piece = "wave" + (i + 1);
    const box = stage.pieces[piece];
    // Its back stays over the edge. Only the white water runs on into the picture.
    const run = i === 5 ? 34 * own : 0;
    stage.add({
      piece,
      x: (box.width / box.unit / 2) * size - 6 + run,
      foot,
      far,
      size,
      mode: MODE.flow,
      // It grows on its way up, and sinks when it is over.
      stretch: i < 3 ? 0.86 + 0.2 * own : i > 3 ? 1.04 - 0.24 * own : 1.02,
      shown: Math.min(1, i === 0 ? comes * 0.4 : comes, goes * (i === 5 ? 0.35 : 1)),
    });
  }
  return wave;
}

// He takes off on the back of the wave, drops down its face, and rides in front of the falling lip.
function drawSurfer(stage, { width, height, foot, far, size }, age) {
  const share = (age - RIDE.from) / (RIDE.to - RIDE.from);
  if (share < 0 || share > 1) {
    return;
  }
  const drop = Math.min(1, share * 2.6);
  const x = width * (0.42 + 0.2 * drop + 0.2 * share);
  const up = 0.62 * (1 - drop) ** 1.6 + 0.12 + 0.07 * Math.sin(share * 11);
  stage.add({
    piece: share < 0.25 || share > 0.72 ? "surfer1" : "surfer2",
    x,
    foot: foot - height * up,
    far: far - 0.004,
    size: 0.42 * size,
    turn: 0.5 * (1 - drop) - 0.12 * Math.cos(share * 11),
    shown: Math.min(1, share * 12, (1 - share) * 7),
  });
}
