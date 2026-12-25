// How one dot looks: a sharp core with a small soft light around it. In the night its middle is a bit lighter. By day it is not: on a
// white cloud the dot would look like a ring.
// So many radii of the core the light reaches, and the drawing with it.
export const LIGHT = 2.8;
export const SPREAD = 3;
// The middle of the thin ring around a saved camera. It stays inside of the light, so the dots around it keep their room.
export const RING = 2.1;

// away: from the middle, in radii of the core. pixel: one pixel of the screen in radii. day: 0 in the night. The color is multiplied
// by its alpha already, so more color than alpha is light. saved: 1 for a dot with the ring.
export const DOT_STYLE = `
vec4 dotAt(float away, float pixel, float day, float saved, vec3 tint) {
  float core = 1.0 - smoothstep(1.0 - 0.6 * pixel, 1.0 + 0.6 * pixel, away);
  float halo = 0.55 * pow(max(0.0, 1.0 - away / ${LIGHT}), 2.4);
  vec3 heart = mix(tint, vec3(1.0), 0.45 * (1.0 - day) * (1.0 - smoothstep(0.0, 0.7, away)));
  float ring = 0.85 * saved * (1.0 - smoothstep(0.3 * pixel, 1.1 * pixel, abs(away - ${RING})));
  vec4 around = mix(vec4(tint, mix(0.5, 1.0, day)) * halo, vec4(tint, 1.0), ring);
  return mix(around, vec4(heart, 1.0), core);
}`;
