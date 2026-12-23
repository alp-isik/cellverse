// The sky of a whole painting: the same colors, stars, moon and lightning as over the lake (engine/shader-sky.js). It is
// lower, so it has values of its own.

import { SKY_PARTS } from "../../engine/shader-sky.js";

export const SKY = `
uniform int uHorizon;
${SKY_PARTS}
// The northern lights are made for a high sky. A low strip of sky shows more of them.
uniform float uSkyStretch;

vec3 skyAt(ivec2 p, vec2 u) {
  vec2 high = vec2(u.x, u.y * uSkyStretch);
  return boltAt(openSkyAt(p, u, high), high);
}
`;
