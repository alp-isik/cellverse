// How one dot looks: a sharp core in a soft dark rim, with a small soft light around both. The rim is what makes a dot stand out on the
// lights of a city, on snow and on clouds: it takes the light away right around the core. On dark ground nobody sees it. In the night the
// middle of the core is a bit lighter. By day it is not: on a white cloud the dot would look like a ring.
// So many radii of the core the light reaches, and the drawing with it.
export const LIGHT = 2.8;
export const SPREAD = 3;
// The rim, in pixels of the page, the same around a small dot: full so far around the core, and gone at the other number.
const RIM = 0.8;
export const RIM_END = 2.6;
// The middle of the thin ring around a saved camera. It stays inside of the light, so the dots around it keep their room.
export const RING = 2.1;

// away: from the middle, in radii of the core. pixel: one pixel of the screen in radii. radius: of the core, in pixels of the page.
// day: 0 in the night. The color is multiplied by its alpha already, so more color than alpha is light. saved: 1 for a dot with the ring.
export const DOT_STYLE = `
const vec3 RIM_COLOR = vec3(0.012, 0.03, 0.075);
vec4 dotAt(float away, float pixel, float radius, float day, float saved, vec3 tint) {
  float core = 1.0 - smoothstep(1.0 - 0.6 * pixel, 1.0 + 0.6 * pixel, away);
  float halo = 0.55 * pow(max(0.0, 1.0 - away / ${LIGHT}), 2.4);
  float rim = mix(0.85, 0.72, day) * (1.0 - smoothstep(${RIM.toFixed(1)}, ${RIM_END.toFixed(1)}, (away - 1.0) * radius));
  vec3 heart = mix(tint, vec3(1.0), 0.45 * (1.0 - day) * (1.0 - smoothstep(0.0, 0.7, away)));
  float ring = 0.85 * saved * (1.0 - smoothstep(0.3 * pixel, 1.1 * pixel, abs(away - ${RING})));
  vec4 light = vec4(tint, mix(0.5, 1.0, day)) * halo * mix(1.0, 0.35, rim);
  vec4 around = light + vec4(RIM_COLOR, 1.0) * rim * (1.0 - light.a);
  around = mix(around, vec4(tint, 1.0), ring);
  return mix(around, vec4(heart, 1.0), core);
}`;
