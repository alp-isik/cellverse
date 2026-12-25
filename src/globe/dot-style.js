// How one dot looks: matte paint, one flat color without any light around it, a bit darker at night. A thin dark edge holds it on snow
// and sand.
// So many radii of the dot the drawing reaches.
export const SPREAD = 2;

// away: from the middle, in radii of the dot. pixel: one pixel of the screen in radii. day: 0 in the night. The color is multiplied by
// its alpha already.
export const DOT_STYLE = `
vec4 dotAt(float away, float pixel, float day, vec3 tint) {
  float edge = 1.0 - smoothstep(1.5 - 0.6 * pixel, 1.5 + 0.6 * pixel, away);
  float paint = 1.0 - smoothstep(1.15 - 0.6 * pixel, 1.15 + 0.6 * pixel, away);
  return mix(vec4(0.0, 0.0, 0.0, 0.45) * edge, vec4(tint * mix(0.86, 1.0, day), 1.0), paint);
}`;
