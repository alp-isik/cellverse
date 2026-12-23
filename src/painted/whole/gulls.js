// The gulls of a view with a sea: see birds/perching.js.

import { makeBirds } from "../birds/birds.js";
import { makePerching } from "../birds/perching.js";

// How many units a meter is for a gull of size 1: its wings are 16 units wide then.
export const GULL_METER = 11.4;
const ROUND = 170;

// perches: [{ x, y, far, size }], where the feet stand. sky: { top, bottom, far, size }, the rows they fly in. horizon: the row of
// our eyes.
export function makeGulls({ stage, art, horizon }, { count, perches, sky }) {
  const birds = makeBirds({ stage, list: art.birdList, horizon });
  const withMeter = (place) => ({ ...place, meter: GULL_METER * place.size });
  return makePerching(birds, {
    name: "gull",
    count,
    perches: perches.map(withMeter),
    sky: withMeter(sky),
    rounds: [3, 9],
    round: ROUND,
    horizon,
    isOut: ({ hour, weather }) => hour.night < 0.75 && !weather.isStormy,
  });
}
