// The falls of the Akerselva and the dark pool under them. In the mask, a pixel of the falls says how many seconds ago its water
// left the edge (red), which column of the edge it comes from (green), and how far inside the summer water it lies (blue): see
// tools/painted/falling_water.py. So the threads go around each rock, and get faster on their way.

import { RAIN_RINGS } from "../../whole/shaders/pond.js";
import { RIVER_PARTS } from "../../whole/shaders/river.js";

export const FALLS = `${RIVER_PARTS}
${RAIN_RINGS}
// How much water there is: 1 is a summer day.
uniform float uFlow;
const float FOOT = 289.2;

vec3 iceOf(float grain, float snowy) {
  vec3 ice = mix(vec3(0.5, 0.66, 0.8), vec3(0.93, 0.97, 1.0), grain);
  return mix(ice, vec3(0.93, 0.96, 1.0), 0.7 * snowy);
}

vec3 fallAt(ivec2 at, vec2 u, vec3 day, vec4 more, float mean) {
  float far = texelFetch(uMask, at, 0).g;
  float seconds = more.r * 4.0, edge = 160.0 + more.g * 288.0, inside = more.b * 15.0 - 3.0;
  // The water of each column has its own time, so no line runs across the falls.
  float gone = seconds - uTime + 0.7 * noise(vec2(edge * 0.4, 3.0));
  float sway = 0.8 * noise(vec2(edge * 0.05, uTime * 0.5));
  // Near a bank the threads follow it.
  float across = edge + 0.4 * inside + sway;
  float clump = noise(vec2(across * 0.2, gone * 6.0));
  float strand = noise(vec2(across * 0.5, gone * 12.0 + 20.0));
  float fine = noise(vec2(across * 1.1, gone * 21.0 + 40.0));
  float run = clump * 0.34 + strand * 0.38 + fine * 0.28;
  // At its sides the water is thin: there the wet rock shows between the threads.
  float thick = inside * 0.32 + (uFlow - 1.0) * 4.0 + 2.2 * (run - 0.44);
  vec3 rock = mix(vec3(0.13, 0.14, 0.16), day * 0.62, step(inside, 0.0));
  // Over the edge it is smooth and dark. On its way it is torn into white.
  float torn = smoothstep(0.02, 0.4, seconds);
  vec3 water = mix(vec3(0.38, 0.53, 0.66), vec3(0.95, 0.98, 1.0), smoothstep(0.44 - 0.16 * torn, 0.74 - 0.16 * torn, run));
  // The light and shade of the steps under it stay where they are painted.
  water = mix(water * (0.7 + 0.42 * smoothstep(0.35, 0.8, mean)), day, mix(0.6, 0.3, torn));
  // At its foot it boils up, with no threads.
  float boil = noise(vec2(u.x * 0.22, u.y * 0.34 + uTime * 2.1)) * 0.6 + noise(vec2(u.x * 0.6 + 9.0, u.y * 0.8 + uTime * 3.4)) * 0.4;
  float foot = smoothstep(11.0, 1.0, FOOT - u.y + 5.0 * (boil - 0.5));
  water = mix(water, mix(vec3(0.7, 0.8, 0.88), vec3(1.0), smoothstep(0.3, 0.6, boil)), foot);
  vec3 c = mix(rock, water, smoothstep(-0.05, 0.25, thick + 3.0 * foot));
  // Ice hangs on the sides, and the strong water in the middle stays open.
  float ice = uIce * (0.8 + 5.0 * noise(vec2(edge * 0.35, seconds * 2.0)));
  bool isIce = uIce > 0.05 && (inside < ice || thick < 0.2);
  if (isIce) c = iceOf(smoothstep(0.2, 0.8, noise(vec2(u.x * 0.9, u.y * 0.13)) * 0.7 + noise(u * vec2(2.1, 0.6)) * 0.3), uSnowed * step(inside, 0.5 * ice));
  return lampLight(mix(lightUp(c, 0.6, 0.0, far), uHaze, 0.08 * uNight), c, u);
}

// The pool: it mirrors the banks, and foam drifts on it from the falls toward us.
vec3 poolAt(ivec2 p, vec2 u, vec4 more) {
  vec2 g = inGrain(u);
  Mirror it = riverAt(g, more);
  float away = waterAway(u.y), near = clamp(1.0 / away, 0.0, 1.0);
  float down = u.y - FOOT;
  // How near the falls are: the pool never freezes there.
  vec2 place = floorPlace(u.x, away);
  float uneven = 40.0 * (noise(place * vec2(1.4, 2.0) + 30.0) - 0.5);
  float side = smoothstep(80.0, 150.0, u.x + uneven) * smoothstep(500.0, 430.0, u.x + uneven);
  float wild = side * smoothstep(38.0, 0.0, down);
  float late = 0.1 + 1.0 * wild + 0.45 * side + 0.2 * noise(place * vec2(2.1, 3.0)) + 0.1 * noise(place * vec2(7.0, 9.0));
  if (uIce > late) {
    float waves = noise(place * vec2(3.0, 7.0)) * 0.6 + noise(place * vec2(9.0, 19.0)) * 0.4;
    float covered = smoothstep(-0.04, 0.04, uSnowed - 0.1 - 0.6 * noise(place * vec2(1.7, 3.6) + 5.0));
    vec3 ice = mix(iceOf(0.35 * waves, 0.0), mix(vec3(0.8, 0.87, 0.95), vec3(0.98, 0.99, 1.0), smoothstep(0.3, 0.6, waves)), covered);
    // Its rim over the open water is white and thick.
    ice = mix(ice, vec3(1.0), 0.6 * smoothstep(0.05, 0.0, uIce - late));
    it.push = vec2(noise(u) - 0.5, noise(u + 9.0) - 0.5) * 7.0;
    return mix(lightUp(ice, 0.7, 0.0, depthOf(away)), seenIn(it, p, u), 0.2 * (1.0 - covered));
  }
  float drop = dropsAt(u, near);
  it.push = it.push * (1.0 + 1.3 * wild) + drop * 3.0;
  vec3 seen = mix(seenIn(it, p, u), uMist, 0.7 * uFog * uFogMirror);
  vec3 c = lightOnRiver(mix(it.color, seen, it.share), u, it);
  // Foam: dense where the water comes down, then in flecks that get fewer on their way to us.
  vec2 drift = vec2(place.x * 5.0, (away + uTime * 0.09) * 13.0);
  float flecks = noise(drift + 0.8 * noise(drift * 0.5 + uTime * 0.13)) * 0.6 + noise(drift * vec2(2.6, 2.2) + vec2(uTime * 0.1, 4.0)) * 0.4;
  float boil = noise(vec2(g.x * 0.16, g.y * 0.8 - uTime * 1.1)) * 0.55 + noise(vec2(g.x * 0.5, g.y * 1.6 - uTime * 1.7)) * 0.45;
  float most = side * exp(-down / 13.0) * uFlow;
  float foam = max(smoothstep(0.02, 0.12, flecks - 0.86 + 0.42 * most), side * smoothstep(0.0, 0.2, boil - 0.12 - down / 9.0));
  c = mix(c, lightUp(vec3(0.88, 0.94, 0.97), 0.7, 0.0, depthOf(away)), 0.85 * foam);
  return mix(c, uBands[5], 0.6 * drop);
}

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  ivec2 at = onArt(ivec2(u * uScale));
  if (materialAt(at) == STREAM) return fallAt(at, u, day, more, mean);
  return poolAt(p, u, more);
}
`;
