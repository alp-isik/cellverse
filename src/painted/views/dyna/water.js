// The open fjord seen from a small boat: it mirrors like the river of a city (whole/shaders/river.js), with thin bright ripples, rings
// where rain falls, and white crests when it blows hard.

import { RAIN_RINGS } from "../../whole/shaders/pond.js";
import { RIVER_PARTS } from "../../whole/shaders/river.js";

export const OPEN_FJORD = `${RIVER_PARTS}
${RAIN_RINGS}
vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  // The waves have the pixels of the painting.
  vec2 g = inGrain(u);
  Mirror it = riverAt(g, more);
  float away = waterAway(u.y), near = clamp(1.0 / away, 0.0, 1.0);
  float drop = dropsAt(u, near), gust = windAt(u.x);
  it.push += drop * 3.0;
  vec3 seen = mix(seenIn(it, p, u), uMist, 0.7 * uFog * uFogMirror);
  vec3 c = lightOnRiver(mix(it.color, seen, it.share), u, it);
  // Each ripple is a short thin line that the wind carries.
  float thin = noise(vec2(g.x * mix(0.2, 0.045, near) - uWindSide * uTime * 0.5, g.y * mix(1.7, 0.6, near) + uTime * 0.2));
  c = mix(c, uBands[6], 0.3 * smoothstep(0.76, 0.82, thin) * (0.35 + 0.65 * min(1.0, gust)));
  // From about 30 km/h on, crests break and leave some foam.
  float rough = smoothstep(0.95, 1.7, gust);
  if (rough > 0.0) {
    vec2 at = vec2(g.x * mix(0.3, 0.055, near) - uWindSide * uTime * 0.7, g.y * mix(1.4, 0.34, near) + uTime * 0.1);
    float crest = noise(at) * 0.7 + noise(at * vec2(2.7, 2.2) + 11.0) * 0.3;
    c = mix(c, lightUp(vec3(0.86, 0.92, 0.94), 0.8, 0.0, depthOf(away)), 0.75 * smoothstep(0.7, 0.76, crest) * rough);
  }
  return mix(c, uBands[5], 0.6 * drop);
}
`;
