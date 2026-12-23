// The water of a lake: it mirrors its shores like the river of a city (river.js), with no stream in it. Rain draws rings on it. In the
// frost it freezes from its shores, and the snow covers the ice. In the mask, a pixel of water also says how near the shore is (green).

import { RAIN_RINGS } from "./pond.js";
import { RIVER_PARTS } from "./river.js";

const NO_TRACK = "vec2 trackAt(vec2 place) { return vec2(99.0, 0.0); }";

// track: the code of trackAt, for a lake where people skate. ripple: how far its waves pull the image apart: high towers need less, or
// they are only noise.
export const makeLake = ({
  track = NO_TRACK,
  beach = "0.0",
  ripple = "1.0",
} = {}) => `${RIVER_PARTS}
${RAIN_RINGS}
// The sand under the shallow water at the beach.
uniform vec3 uSand;

// How far a place is from the middle line of the ring that is swept for the skaters, in bottoms, and how far along it.
${track}
// How much of a shore is a beach with flat sand under the water, from 0 to 1.
const float BEACH = ${beach};

// The lake in the frost: clear ice with cracks, snow that the wind laid on it, and the swept ring. It mirrors only a bit.
Mirror iceAt(vec2 u, Mirror water, float away) {
  vec2 place = floorPlace(u.x, away);
  // Far away the cracks and the waves of the snow are thinner than a pixel.
  float seen = 1.0 - smoothstep(5.0, 16.0, away);
  float crack = min(abs(noise(place * vec2(0.8, 1.1) + 3.0) - 0.5), 0.7 * abs(noise(place * vec2(2.3, 2.9) + 30.0) - 0.5));
  vec3 ice = mix(vec3(0.33, 0.45, 0.53), vec3(0.5, 0.63, 0.7), noise(place * vec2(1.1, 1.6) + 20.0));
  ice = mix(ice, vec3(0.8, 0.89, 0.94), 0.75 * seen * (1.0 - smoothstep(0.004, 0.018, crack)));
  float waves = noise(place * vec2(1.3, 3.6)) * 0.55 + noise(place * vec2(4.1, 9.0) + 7.0) * 0.3 + noise(place * vec2(13.0, 24.0)) * 0.15;
  vec3 snow = mix(vec3(0.93, 0.955, 0.985), mix(vec3(0.72, 0.8, 0.91), vec3(0.98, 0.99, 1.0), smoothstep(0.3, 0.62, waves)), 0.25 + 0.75 * seen);
  // The first snow lies in long patches.
  float covered = smoothstep(-0.03, 0.03, uSnowed * 1.5 - 0.3 - noise(place * vec2(0.55, 1.5) + 9.0) * 0.7 - 0.25 * noise(place * vec2(2.4, 6.0)));
  vec2 track = trackAt(place);
  float off = abs(track.x);
  // Nobody sweeps it before the ice holds everywhere.
  float swept = (1.0 - smoothstep(0.3, 0.34, off + 0.03 * noise(place * 5.0))) * step(0.96, uIce);
  // The skates leave long thin lines, and a low bank of snow lies on both sides.
  float lines = smoothstep(0.72, 0.8, noise(vec2(track.y * 0.7, track.x * 34.0)) * 0.6 + noise(vec2(track.y * 1.9 + 9.0, track.x * 61.0)) * 0.4);
  vec3 floor_ = mix(ice, vec3(0.86, 0.92, 0.96), max(0.55 * lines * seen, 0.3));
  vec3 c = mix(ice, snow, covered);
  c = mix(c, vec3(1.0), 0.7 * covered * (1.0 - smoothstep(0.0, 0.07, abs(off - 0.4))));
  c = mix(c, floor_, swept * covered);
  float bare = 1.0 - covered * (1.0 - swept);
  c = lightUp(c, mix(0.8, 0.6, bare), 0.0, depthOf(away));
  // Ice is a dull mirror.
  vec2 dull = vec2(noise(u * vec2(0.9, 0.5)) - 0.5, noise(u * vec2(0.7, 0.4) + 9.0) - 0.5) * vec2(3.0, 9.0);
  return Mirror(c, bare * mix(0.16, 0.42, smoothstep(1.6, 9.0, away)), water.under, water.away, water.level, dull, vec4(0.0));
}

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  // The small waves have the pixels of the painting.
  Mirror it = riverAt(inGrain(u), more);
  it.push *= ${ripple};
  float away = waterAway(u.y), near = clamp(1.0 / away, 0.0, 1.0);
  float shore = more.g, beach = BEACH * shore * smoothstep(3.6, 2.6, away);
  // It closes from the beach and the shores, and the middle comes last.
  vec2 place = floorPlace(u.x, away);
  float late = 0.08 + 0.62 * (1.0 - shore) + 0.14 * noise(place * vec2(0.9, 0.7)) + 0.1 * noise(place * vec2(3.1, 2.3) + 5.0);
  bool isIce = uIce > late;
  float drop = 0.0;
  if (isIce) {
    it = iceAt(u, it, away);
  } else {
    drop = dropsAt(u, near);
    it.push += drop * 3.0;
    // At the beach we see the sand through the water, and small waves run up to it.
    vec3 sand = lightUp(uSand * (0.86 + 0.5 * it.waves.x), 0.5, 0.0, depthOf(away));
    it.color = mix(it.color, sand, 0.72 * beach * beach);
    it.share *= 1.0 - 0.5 * beach * beach;
  }
  // Snow on the trees shows weaker in the water.
  it.share *= 1.0 - 0.3 * uSnowed;
  vec3 seen = mix(seenIn(it, p, u), uMist, 0.7 * uFog * uFogMirror);
  vec3 c = mix(it.color, seen, it.share);
  if (isIce) return c;
  // Short thin ripples, lighter than the water, drift over it with the wind.
  vec2 g = inGrain(u);
  float thin = noise(vec2(g.x * mix(0.16, 0.05, near) - uWindSide * uTime * 0.35, g.y * mix(1.6, 0.72, near) + uTime * 0.12));
  c *= 1.0 + 0.17 * smoothstep(0.7, 0.78, thin) * (0.4 + 0.6 * windAt(u.x)) * (1.0 - beach);
  c = lightOnRiver(c, u, it);
  float run = 0.9 + 0.07 * sin(uTime * 0.9 + 5.0 * noise(vec2(u.x * 0.02, uTime * 0.05)));
  float edge = (1.0 - smoothstep(0.0, 0.03, abs(beach - run))) * step(0.42, noise(vec2(u.x * 0.16 + uTime * 0.1, uTime * 0.4)));
  c = mix(c, uBands[6], 0.55 * edge);
  return mix(c, uBands[5], 0.6 * drop);
}
`;
