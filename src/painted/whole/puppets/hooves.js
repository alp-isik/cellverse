// Where the 4 feet of an animal are, on a way of some strides: one foot after the other, or 2 at once in a trot. Like the feet
// of people (steps.js), each one stands on its spot until the body is past it. At both ends all 4 stand under the body.

import { clamp } from "../../engine/math.js";

// beats: when each foot leaves the ground, as shares of a stride: near hind, near front, far hind, far front. down: how much
// of a stride a foot stands.
export const GAITS = {
  walk: { beats: [0, 0.25, 0.5, 0.75], down: 0.62 },
  trot: { beats: [0, 0.5, 0.5, 0], down: 0.42 },
  // Both hind feet, then both front feet, and a moment in the air.
  gallop: { beats: [0.08, 0.5, 0, 0.4], down: 0.3 },
};

// done: how many strides the body has gone, of all the strides of this way. Gives { isDown, at, share } or { isDown: false, from, to,
// share }, like getFoot in steps.js, in strides.
export function getHoof(done, all, foot, { beats, down }) {
  const half = down / 2;
  const beat = beats[foot];
  const first = beat - half > 0.1 ? beat - half : beat + 1 - half;
  // At the end one foot after the other comes under the body.
  const gathers = all - 0.42 + 0.4 * beat;
  let spot = 0;
  let next = first;
  // The first steps are short, and one after the other too.
  let comes = Math.max(first - half, 0.08 + 0.32 * Math.max(0, first + half - 0.5));
  let leaves = first < 0.5 ? comes - 0.08 : Math.max(0.16, comes - (1 - down));
  let isFirst = true;
  while (true) {
    if (spot >= all) {
      return { isDown: true, at: all - done, share: 0.5 };
    }
    // The last step is a short one: all feet come together.
    if (next > all - half || leaves > gathers) {
      next = all;
      leaves = Math.min(leaves, gathers);
      comes = Math.min(all, leaves + 0.1);
    }
    if (done < leaves) {
      const from = spot - half;
      const share = isFirst ? 0.5 : clamp((done - from) / Math.max(0.01, leaves - from));
      return { isDown: true, at: spot - done, share };
    }
    if (done < comes) {
      return {
        isDown: false,
        from: spot - done,
        to: next - done,
        share: clamp((done - leaves) / Math.max(0.01, comes - leaves)),
        isShort: next - spot < 0.6,
      };
    }
    isFirst = false;
    spot = next;
    leaves = spot + half;
    next = spot + 1;
    comes = next - half;
  }
}
