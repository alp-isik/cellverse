// Thunder: in a storm, lightning strikes at uneven times (see getStrike).

import { pseudoRandom } from "../../core/math.js";

// The time is cut into turns this long. Most of them have one strike, at a moment of its own.
const TURN_SECONDS = 8;
const LATEST_IN_TURN = 7;
const TURNS_WITH_STRIKE = 0.82;
const FLASH_SECONDS = 0.3;
// Most bolts strike 2 or 3 times through the same air. Never more: over 3 flashes in a second can hurt.
const MOST_FLASHES = 3;
const FLASH_AGAIN_AFTER = [0.14, 0.32];

// The number of the last strike, the time it struck, and how far its flash has faded:
// fade is 1 at the strike and 0 when the flash is over.
export function getStrike(time) {
  let number = Math.floor(time / TURN_SECONDS);
  while (!hasStrike(number) || getStrikeTime(number) > time) {
    number -= 1;
  }
  const strikeTime = getStrikeTime(number);
  return { number: number, time: strikeTime, fade: getFlicker(number, time - strikeTime) };
}

// How bright a strike is so many seconds after its start: each flash is weaker than the one before it.
function getFlicker(number, seconds) {
  const [soonest, latest] = FLASH_AGAIN_AFTER;
  const count = 1 + Math.floor(pseudoRandom(number, 5) * MOST_FLASHES);
  let brightest = 0;
  let start = 0;
  for (let flash = 0; flash < count && seconds >= start; flash++) {
    brightest = Math.max(brightest, 1 - 0.18 * flash - (seconds - start) / FLASH_SECONDS);
    start += soonest + (latest - soonest) * pseudoRandom(number, 20 + flash);
  }
  return brightest;
}

const hasStrike = (number) => number === 0 || pseudoRandom(number, 7) < TURNS_WITH_STRIKE;
// The first strike comes at once.
const getStrikeTime = (number) =>
  number <= 0
    ? number * TURN_SECONDS
    : TURN_SECONDS * number + pseudoRandom(number, 6) * LATEST_IN_TURN;
