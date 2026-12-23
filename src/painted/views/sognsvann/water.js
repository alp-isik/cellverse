// The water of a forest lake (whole/shaders/lake.js), with a sandy beach. In the frost a ring is swept for the skaters.

import { makeLake } from "../../whole/shaders/lake.js";

const TRACK = `vec2 trackAt(vec2 place) {
  vec2 from = (place - vec2(1.2, 8.6)) / vec2(9.5, 6.2);
  return vec2((length(from) - 1.0) * 6.2 + 1.5 * (noise(place * 0.28 + 3.0) - 0.5) + 0.2 * (noise(place * 0.9) - 0.5), atan(from.x, from.y) * 8.0);
}`;

export const FOREST_LAKE = makeLake({ track: TRACK, beach: "1.0" });
