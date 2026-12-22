// A big wave that stands up at the left edge of the picture, curls over and falls into white water, in 21 pictures
// (tools/painted/beach_wave.py). It is one of the waves of the beach (shaders/surf.js): it comes in with the rows of
// foam, and what is left of it runs on as one of them.

import { clamp, getRandom, step } from "../engine/math.js";
import { getDepth, getFloorAway } from "./floor.js";
import { MODE } from "./kinds.js";
import { WAVE_SECONDS, getWayOut } from "./shaders/surf.js";

const DAY_SECONDS = 24 * 3600;
// When it shows which picture: [seconds, number]. The full tube stays for a moment.
const PICTURES = [
  [0, 0],
  [1.4, 0],
  [3.6, 4],
  [5.4, 8],
  [6.6, 12],
  [7.5, 12.6],
  [8.7, 16],
  [9.9, 20],
  [11.6, 20],
];
const LAST = 20;
const GROWS = 1.8;
const FALLS = 8.2;
const SINKS = 10;
const ENDS = PICTURES.at(-1)[0];
// It begins so many seconds before it reaches the shore.
const EARLY = 20.5;
// In every group of waves there is place for one big one.
const GROUP = 4;
// How often somebody rides one, and when: from the moment it stands up until it falls.
const SURFER_SHARE = 0.17;
const RIDE = { from: 3.4, to: 8.2 };

// The numbers of the waves that are big: more of them when the sea is rough.
function getBigWave(group, roughness) {
  if (getRandom(group, 12) > 0.78 + 0.2 * roughness) {
    return null;
  }
  return group * GROUP + Math.floor(getRandom(group, 15) * 2);
}

// reach: how far out the wave is at the left edge, times the rows that it stands under the horizon. hasSurfer: true when
// somebody may ride it. Gives what the shader of the waves must know: [number of the wave, how much foam it brings].
export function drawBigWave(stage, { reach, horizon, tilt, hasSurfer }, { time, weather }) {
  // The same clock as the shader of the waves.
  const seconds = time - Math.floor(time / DAY_SECONDS) * DAY_SECONDS;
  const newest = Math.floor((seconds + EARLY) / WAVE_SECONDS / GROUP);
  let foam = [-1, 0];
  for (const group of [newest - 2, newest - 1, newest]) {
    const number = getBigWave(group, Math.min(1, weather.wind));
    const age = seconds + EARLY - number * WAVE_SECONDS;
    if (number === null || age < 0 || age > EARLY + 3) {
      continue;
    }
    foam = [number, step(age, FALLS, FALLS + 1.4)];
    if (age < ENDS) {
      const wave = getWave(age, group, { reach, horizon, tilt });
      drawPictures(stage, wave, age);
      if (hasSurfer && getRandom(group, 14) < SURFER_SHARE) {
        drawSurfer(stage, wave, age);
      }
    }
  }
  return foam;
}

// Where its foot is, and how big it is. Size 1 is as painted.
function getWave(age, group, { reach, horizon, tilt }) {
  const under = reach / getWayOut(EARLY - age);
  const size = (0.88 + 0.2 * getRandom(group, 13)) * (0.72 + 0.28 * Math.min(1.25, under / 42));
  return {
    foot: horizon + under,
    far: getDepth(getFloorAway(horizon + under, horizon)),
    size,
    tilt,
  };
}

// The number of the picture at this age, with the way to the next one as its fraction.
function getPicture(age) {
  const next = Math.max(
    1,
    PICTURES.findIndex(([seconds]) => seconds > age),
  );
  const [[from, first], [to, second]] = [PICTURES[next - 1], PICTURES[next]];
  return first + ((second - first) * (age - from)) / (to - from);
}

// The next picture comes over the last one pixel by pixel.
function drawPictures(stage, { foot, far, size, tilt }, age) {
  const now = getPicture(age);
  const first = Math.min(LAST, Math.floor(now));
  const sink = clamp((age - SINKS) / (ENDS - SINKS));
  const look = {
    foot,
    far,
    size,
    turn: tilt,
    mode: MODE.flow,
    // It grows out of the flat sea, and its white water sinks back into it.
    stretch: 0.3 + 0.7 * step(age, 0, GROWS) - 0.5 * sink,
  };
  const shown = Math.min(1, age, (1 - sink) * 2);
  for (const [number, share] of [
    [first, 1],
    [first + 1, now - first],
  ]) {
    if (number <= LAST && share > 0) {
      const piece = "wave" + (number + 1);
      const { width, unit } = stage.pieces[piece];
      // The left edge of the picture cuts it.
      stage.add({ ...look, piece, x: (width / unit / 2) * size - 7, shown: shown * share });
    }
  }
}

// He takes off on the back of the wave, drops down its face, and rides out before the falling lip.
function drawSurfer(stage, { foot, far, size, tilt }, age) {
  const share = (age - RIDE.from) / (RIDE.to - RIDE.from);
  if (share < 0 || share > 1) {
    return;
  }
  const drop = Math.min(1, share * 1.9);
  const x = (70 + 78 * drop + 62 * share) * size;
  const up = (6 + 58 * (1 - drop) ** 1.5 + 5 * Math.sin(share * 9)) * size;
  stage.add({
    piece: share < 0.2 || share > 0.75 ? "surfer1" : "surfer2",
    x,
    foot: foot - up + tilt * (x - 160 * size),
    far: far - 0.004,
    size: 0.42 * size,
    turn: 0.55 * (1 - drop) - 0.1 * Math.cos(share * 9),
    shown: Math.min(1, share * 12, (1 - share) * 7),
  });
}
