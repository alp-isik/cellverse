// The sea near the poles: open water like in a fjord (sea.js), and the ice that comes with the frost. First single floes
// drift on it, then they lie side by side with dark water between them, and at last one white field with cracks goes up to
// the horizon. It grows from the shore outward. In the mask, a small pool on the land is a stream.

import { SEA } from "./sea.js";

export const ICE_SEA = `${SEA.replace("vec3 waterAt(", "vec3 openSeaAt(")}
// How far the floes have drifted, in bottoms, and how much of the ground is frozen, for the pool.
uniform vec3 uDriftIce;

vec2 floePoint(vec2 cell) {
  return 0.16 + 0.68 * vec2(random(ivec2(cell)), random(ivec2(cell) + 57));
}

// The floe at a place seen from above: how far it is to its edge, and its own number. 0 is open water.
vec2 floeAt(vec2 place, float shore) {
  vec2 at = (place + uDriftIce.xy) / vec2(2.3, 1.75);
  // The edges are not straight.
  at += 0.16 * (vec2(noise(at * 3.1), noise(at * 3.1 + 40.0)) - 0.5);
  vec2 cell = floor(at);
  float first = 9.0, second = 9.0;
  vec2 own = cell;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 other = cell + vec2(x, y);
    float away = length(other + floePoint(other) - at);
    if (away < first) { second = first; first = away; own = other; }
    else if (away < second) second = away;
  }
  float number = random(ivec2(own) + 113);
  // A field of ice holds to the land. Farther out, more and more floes come.
  float held = smoothstep(0.28, 0.75, uIce) * (1.0 - smoothstep(0.0, 0.25 + 0.9 * uIce, shore));
  float cover = 1.12 * smoothstep(0.02, 0.86, uIce) + held;
  if (number > cover) return vec2(0.0);
  // Small gaps close when more ice presses.
  float gap = mix(0.2, 0.012, smoothstep(0.1, 0.95, uIce + 0.5 * held)) + 0.12 * number * (1.0 - uIce);
  return vec2(max(0.0, second - first - gap), number);
}

// The snow on the ice: laid in low waves by the wind, blue in its shade.
vec3 iceColor(vec2 place, vec2 floe, float far) {
  float waves = noise(place * vec2(1.1, 3.4) + floe.y * 30.0) * 0.55 + noise(place * vec2(3.7, 9.0)) * 0.3 + noise(place * vec2(13.0, 21.0)) * 0.15;
  // Clear steps of light, like in the paintings, with a broken edge.
  float tone = floor(5.0 * smoothstep(0.24, 0.66, waves) + 0.8 * noise(place * vec2(31.0, 44.0))) / 5.0;
  vec3 c = mix(vec3(0.68, 0.79, 0.92), vec3(0.975, 0.99, 1.0), min(1.0, tone));
  // The lee side of each small drift is blue.
  float drift = noise(place * vec2(2.4, 11.0) + 60.0);
  c = mix(c, vec3(0.56, 0.71, 0.88), 0.8 * step(0.71, drift) * step(drift, 0.775));
  // Blocks that the pressure pushed up along some of the cracks.
  float ridge = (1.0 - smoothstep(0.03, 0.17, floe.x)) * step(0.35, floe.y) * smoothstep(0.55, 0.95, uIce);
  float block = noise(place * vec2(9.0, 13.0));
  c = mix(c, block > 0.52 ? vec3(1.0) : vec3(0.38, 0.6, 0.8), ridge * step(0.42, noise(place * 2.6 + 11.0)));
  return lightUp(c, 0.82, 0.0, far);
}

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  ivec2 at = onArt(ivec2(u * uScale));
  if (materialAt(at) == STREAM) {
    float far = texelFetch(uMask, at, 0).g;
    if (uDriftIce.z > 0.3 + 0.3 * noise(u / vec2(9.0, 3.0))) {
      vec3 ice = mix(vec3(0.62, 0.78, 0.9), vec3(0.96, 0.98, 1.0), step(0.45, noise(u / vec2(6.0, 2.0) + 5.0)));
      return lampLight(lightUp(ice, 0.8, 0.0, far), ice, u);
    }
    float ripple = noise(vec2(downwind(u.x) * 0.14 - uTime * 0.6, u.y * 1.7 + uTime * 0.3)) - 0.5;
    vec3 sky = skyBand(vec2(u.x, max(0.0, uLevel - 40.0 + 60.0 * ripple * windAt(u.x))), p);
    return mix(lightUp(day * (0.9 + 0.3 * ripple), mean, 0.0, far), sky, 0.62);
  }
  float away = floorAway(u.y);
  vec2 place = floorPlace(u.x, away);
  float far = depthOf(away);
  float shore = more.r;
  // At the horizon a floe is thinner than a pixel: there the sea only gets lighter.
  float farAway = 1.0 - smoothstep(3.6, 5.6, u.y - uLevel);
  if (uIce > 0.0 && farAway > random(p)) {
    vec3 c = openSeaAt(p, u, day, more, mean);
    return mix(c, lightUp(vec3(0.88, 0.93, 0.98), 0.82, 0.0, far), smoothstep(0.05, 0.8, uIce));
  }
  if (uIce > 0.0) {
    vec2 floe = floeAt(place, shore);
    if (floe.x > 0.0) return iceColor(place, floe, far);
    // The side of a floe looks out of the water at its near edge, and its foot shines green through it.
    float high = 0.085 * (BOTTOM - uLevel) / away;
    vec2 behind = floeAt(floorPlace(u.x, floorAway(max(uLevel + 1.0, u.y - high))), shore);
    if (behind.x > 0.0) return lightUp(mix(vec3(0.34, 0.6, 0.78), vec3(0.6, 0.82, 0.92), noise(u * vec2(0.5, 1.5))), 0.6, 0.0, far);
    vec3 c = openSeaAt(p, u, day, more, mean);
    vec2 deep = floeAt(floorPlace(u.x, floorAway(max(uLevel + 1.0, u.y - 2.6 * high))), shore);
    if (deep.x > 0.0) c = mix(c, lightUp(vec3(0.16, 0.55, 0.62), 0.45, 0.0, far), 0.42);
    // Thin new ice makes the water between them dull.
    return mix(c, lightUp(vec3(0.36, 0.48, 0.58), 0.45, 0.0, far), 0.55 * smoothstep(0.45, 0.9, uIce));
  }
  return openSeaAt(p, u, day, more, mean);
}
`;
