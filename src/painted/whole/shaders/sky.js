// The sky of a whole painting: the same colors, stars, moon and lightning as over the lake (engine/shaders.js). The
// clouds are sprites here.

import { SKY_PARTS } from "../../engine/shaders.js";

export const SKY = `
uniform int uHorizon;
${SKY_PARTS}
// The northern lights and the milky way are made for a high sky. A low strip of sky shows more of them.
uniform float uSkyStretch;

vec3 skyAt(ivec2 p, vec2 u) {
  vec3 c = skyBand(u, p);
  float shine = soften(shineAt(u), 9.0, p);
  if (uNight > 0.0) {
    vec2 high = vec2(u.x, u.y * uSkyStretch);
    float way = uDark > 0.0 ? milkyWay(high) * uDark : 0.0;
    c += vec3(0.42, 0.48, 0.66) * soften(way, 8.0, p) * 0.5;
    c += starsAt(u, p, way) * uNight * (1.0 - uCover) * (1.0 - 0.8 * shine);
    if (uAurora > 0.0) c += auroraAt(high) * uAurora * 0.62;
  }
  c = mix(c, uGlow, shine);
  vec2 q = (u - uDisc.xy) / uDisc.z;
  float open = 1.0 - smoothstep(0.25, 0.8, uCover);
  if (uIsSun) {
    float edge = uFine ? 0.5 / uDisc.z : 0.01;
    float inside = (1.0 - smoothstep(1.0 - edge, 1.0 + edge, length(q))) * open;
    c = mix(c, mix(uSun, vec3(1.0, 0.99, 0.94), 0.75 * smoothstep(0.95, 0.2, length(q))), inside);
  } else if (abs(q.x) < 1.1 && abs(q.y) < 1.1) {
    vec4 moon = moonAt(q);
    c = mix(c, moon.rgb, moon.a * (0.35 + 0.65 * uNight) * open);
  }
  return boltAt(c, vec2(u.x, u.y * uSkyStretch));
}
`;
