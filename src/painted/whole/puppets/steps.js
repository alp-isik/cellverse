// Where the feet are on a way of some steps: each foot stands on its spot while the body goes on over it, and then swings to
// its next spot. So a foot never slides. The first step and the last one are shorter, and at both ends the feet stand side
// by side.

import { clamp } from "../../engine/math.js";

// In steps: how far before its spot the body is when a foot comes down, and how far past it when the foot leaves.
const WALK = { comes: 0.48, leaves: 0.72 };
// A runner is in the air between two steps.
const RUN = { comes: 0.3, leaves: 0.42 };
// The share of its time on the ground at which a foot stands flat.
export const FLAT = 0.35;

// done: how many steps the body has gone, of all the steps of this way. foot: 0 goes first, 1 is the other one. rest: where
// it stands at both ends, next to the body, in steps.
// On the ground it gives { isDown: true, at, share }: where it is next to the body, and the share of its time there. In the
// air { isDown: false, from, to, share, wasFlat, willBeFlat }.
export function getFoot(done, all, { foot, rest, isRunning = false }) {
  const { comes, leaves } = isRunning ? RUN : WALK;
  // Its spots: 0, 1, 3, 5 ... or 0, 2, 4 ... The last one is the end of the way.
  const getNumber = (n) => (n === 0 ? 0 : 2 * n - 1 + foot);
  const isEnd = (n) => getNumber(n) >= all;
  const getSpot = (n) => (isEnd(n) ? all + rest : n === 0 ? rest : getNumber(n));
  const getLeave = (n) =>
    isEnd(n) ? Infinity : n === 0 ? Math.max(0.02, foot * leaves) : getNumber(n) + leaves;
  const getCome = (n) => (n === 0 ? -1 : Math.min(all, getNumber(n) - comes));
  let n = Math.max(0, Math.floor((done - leaves + 1 - foot) / 2));
  while (done >= getLeave(n)) {
    n += 1;
  }
  const came = getCome(n);
  if (done >= came) {
    const isResting = came > all - 0.02;
    const share = clamp((done - came) / (Math.min(getLeave(n), came + comes + leaves) - came));
    const isLast = isEnd(n);
    if (n === 0) {
      // The one that waits for the first step of the other goes up to its toes meanwhile.
      const rises = foot === 0 ? 0 : clamp((done - 0.12) / (leaves - 0.12));
      return { isDown: true, at: rest - done, share: FLAT + (1 - FLAT) * rises };
    }
    return {
      isDown: true,
      at: getSpot(n) - done,
      share: isResting ? FLAT : isLast ? Math.min(FLAT, share) : share,
    };
  }
  const left = getLeave(n - 1);
  return {
    isDown: false,
    from: getSpot(n - 1) - done,
    to: getSpot(n) - done,
    share: clamp((done - left) / Math.max(0.01, came - left)),
    wasFlat: n === 1 && foot === 0,
    willBeFlat: came > all - 0.02,
  };
}
