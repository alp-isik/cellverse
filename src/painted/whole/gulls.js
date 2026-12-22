// Gulls that live in a view: each one flies some rounds, comes down on a rock or a post, stands there for a while, and
// goes on. At night they all stand. It follows from the clock alone.

import { getNoise, getRandom, step } from "../engine/math.js";

const FLIGHT = [70, 130];
const REST = [45, 120];
const LANDING_SECONDS = 2.2;
const BEATS = ["gull1", "gull2", "gull3", "gull4", "gull5", "gull6"];
const GLIDE = "gull3";
// Wings up, to brake before the feet are down.
const BRAKE = "gull2";

const between = ([least, most], share) => least + (most - least) * share;

// perches: [{ x, y, far, size }], where the feet stand. sky: { top, bottom, far, size }, the rows they fly in.
export function makeGulls(stage, { count, perches, sky }) {
  function drawGull(i, time, isResting) {
    const round = FLIGHT[1] + REST[1];
    const turn = time / round + getRandom(i, 1);
    const number = Math.floor(turn);
    const seconds = (turn - number) * round;
    const seed = number * 17 + i;
    const rest = between(REST, getRandom(seed, 2));
    // No 2 of them want the same place.
    const getPerch = (n) => perches[(i + count * (((n * 3) % 5) + 5)) % perches.length];
    const from = getPerch(number);
    const to = getPerch(number + 1);
    if (isResting || seconds < rest) {
      const look = Math.floor((time + i * 9) / (4 + 5 * getRandom(i, 7)));
      const pose = isResting ? "gullAsleep" : getRandom(look, i) > 0.7 ? "gullLooks" : "gullStands";
      const side = getRandom(look, i + 40) > 0.5 ? 1 : -1;
      stage.add({ piece: pose, x: from.x, foot: from.y, far: from.far, size: from.size, side });
      return;
    }
    const flight = round - rest;
    const at = (when) => getPlace(from, to, seed, (when - rest) / flight);
    const now = at(seconds);
    const next = at(Math.min(round - 0.01, seconds + 0.4));
    const across = next.x - now.x;
    const isLanding = round - seconds < LANDING_SECONDS;
    const isClimbing = next.y < now.y - 0.12;
    const beat = (seconds * 2.1 + i * 0.3) % 1;
    const isGliding = !isClimbing && getNoise(seconds / 3.1, seed) > 0.42;
    stage.add({
      piece: isLanding ? BRAKE : isGliding ? GLIDE : BEATS[Math.floor(beat * BEATS.length)],
      x: now.x,
      foot: now.y + 4 * now.size,
      far: now.far,
      size: now.size,
      side: across < 0 ? -1 : 1,
      turn: Math.max(-0.35, Math.min(0.35, (next.y - now.y) * 0.05)) * (across < 0 ? -1 : 1),
    });
  }

  // From one place to the other in wide bows through the sky. share goes from 0 to 1.
  function getPlace(from, to, seed, share) {
    const open = step(share, 0, 0.16) * (1 - step(share, 0.84, 1));
    const wide = {
      x: 700 * (getNoise(share * 5, seed) - 0.5) * 1.5 + 320,
      y: sky.top + (sky.bottom - sky.top) * getNoise(share * 6 + 20, seed),
    };
    const direct = step(share, 0.1, 0.9);
    const x = from.x + (to.x - from.x) * direct;
    const y = from.y + (to.y - from.y) * direct;
    const size = from.size + (to.size - from.size) * direct;
    const far = from.far + (to.far - from.far) * direct;
    return {
      x: x + (wide.x - x) * open,
      y: y + (wide.y - y) * open,
      size: size + (sky.size - size) * open,
      far: far + (sky.far - far) * open,
    };
  }

  // In a storm and at night they stay down.
  return function drawGulls({ time, hour, weather }) {
    const isResting = hour.night > 0.75 || weather.isStormy;
    for (let i = 0; i < count; i++) {
      drawGull(i, time, isResting);
    }
  };
}
