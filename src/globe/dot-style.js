// How one dot looks: a small sharp core, and around it the ground takes its color, softer and softer. So the dot belongs to its place.
// So many radii of the dot the drawing reaches.
export const SPREAD = 5;

// away: from the middle, in radii of the dot. pixel: one pixel of the screen in radii. day: 0 in the night. The color is multiplied by
// its alpha already, so more color than alpha is light. glow: 1 for a dot that stands alone, near 0 where many stand close.
export const DOT_STYLE = `
vec4 dotAt(float away, float pixel, float day, float glow, vec3 tint) {
  float core = 1.0 - smoothstep(0.68 - 0.6 * pixel, 0.68 + 0.6 * pixel, away);
  vec3 heart = mix(tint, vec3(1.0), 0.3 * (1.0 - smoothstep(0.0, 0.6, away)));
  float halo = glow * pow(max(0.0, 1.0 - away / mix(2.0, ${SPREAD.toFixed(1)}, glow)), 2.6);
  vec4 ground = vec4(tint, mix(0.45, 1.0, day)) * halo * mix(0.62, 0.72, day);
  return mix(ground, vec4(heart, 1.0), core);
}`;
