// What the programs of every picture on the graphics card share, also the globe: the corners, random numbers, soft edges, the wind,
// and the way to the window.

import { WIND_POINTS } from "./wind.js";

export const CORNERS = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

// Random numbers, soft edges and the wind. Also for the views that are one painting (whole/).
export const TOOLS = `// Fixed random numbers from 0 to 1.
float random(ivec2 at) {
  uvec2 q = uvec2(at + 32768) * uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return float(n >> 8) / 16777216.0;
}
float noise(vec2 at) {
  ivec2 cell = ivec2(floor(at));
  vec2 f = fract(at);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(random(cell), random(cell + ivec2(1, 0)), f.x), mix(random(cell + ivec2(0, 1)), random(cell + ivec2(1, 1)), f.x), f.y);
}
// A 4 x 4 pattern from 0 to 1, for soft edges in whole pixels.
float dither(ivec2 p) {
  int v = ((p.x ^ p.y) & 1) * 8 + (p.y & 1) * 4 + (((p.x ^ p.y) >> 1) & 1) * 2 + ((p.y >> 1) & 1);
  return (float(v) + 0.5) / 16.0;
}
// A soft amount from 0 to 1. On the coarse grid it comes in steps with a pattern between them, like the painting.
float soften(float amount, float steps, ivec2 p) {
  return uFine ? amount : floor(amount * steps + dither(p)) / steps;
}
// The middle of the painted pixel that a place lies in. What code adds to a painting has the size of its pixels too.
const float GRAIN = 1.25;
vec2 inGrain(vec2 u) { return (floor(u * GRAIN) + 0.5) / GRAIN; }
// The side that the wind blows to: 1 is right, -1 left. What drifts to the right in a pattern of noise goes to the left when
// its place is mirrored.
uniform float uWindSide;
float downwind(float x) { return uWindSide < 0.0 ? 640.0 - x : x; }
float windAt(float x) {
  float at = clamp(x / 640.0, 0.0, 1.0) * float(${WIND_POINTS - 1});
  int i = min(int(at), ${WIND_POINTS - 2});
  return mix(uWind[i], uWind[i + 1], at - float(i));
}
`;

// Brings the picture to the window. Each pixel stays sharp, with only its edge soft where the size does not fit.
// uCut: the left and top edge of the shown part, and its size, in pixels of the picture. uFade: how much of the picture shows
// over the one before it (uOld), from 0 to 1. uOldShift: how far away the same place lies in the old picture, as a share of it.
export const SHOW = `#version 300 es
precision highp float;
uniform sampler2D uPicture, uOld;
uniform float uFade;
uniform vec4 uCut;
uniform vec2 uWindow, uOldShift;
out vec4 color;
vec3 pictureAt(vec2 place) {
  vec3 c = texture(uPicture, place).rgb;
  return uFade < 1.0 ? mix(texture(uOld, place + uOldShift).rgb, c, uFade) : c;
}
void main() {
  vec2 size = vec2(textureSize(uPicture, 0));
  vec2 zoom = uWindow / uCut.zw;
  vec2 at = uCut.xy + vec2(gl_FragCoord.x, uWindow.y - gl_FragCoord.y) / zoom;
  at.y = max(at.y, 0.5);
  vec2 f = fract(at);
  vec2 edge = clamp(f * zoom, 0.0, 0.5) + clamp((f - 1.0) * zoom + 0.5, 0.0, 0.5);
  vec2 place = (floor(at) + edge) / size;
  place.y = 1.0 - place.y;
  vec3 c = pictureAt(place);
  // Over the top edge the sky goes on. One pixel of it would run up as a stripe, so there its neighbors are mixed.
  if (uCut.y + (uWindow.y - gl_FragCoord.y) / zoom.y < 0.0) {
    for (int i = 1; i <= 8; i++) c += pictureAt(place + vec2(float(i) * 0.006, 0.0)) + pictureAt(place - vec2(float(i) * 0.006, 0.0));
    c /= 17.0;
  }
  color = vec4(c, 1.0);
}`;
