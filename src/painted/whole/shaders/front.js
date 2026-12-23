// What lies before everything: the beams of a lighthouse in the air, rays of sun between trees, rain, snow, hail and the
// flash of a storm. It is laid over the finished picture: alpha is how much of the picture it hides.

import { FALLING_WEATHER } from "../../engine/shader-sky.js";
import { COMMON } from "./common.js";

export const FRONT = `${COMMON}
out vec4 color;
uniform float uSnow, uHail, uFlash;
${FALLING_WEATHER}
uniform sampler2D uMask;
uniform float uScale;

// How far a stone of hail is over the ground, some seconds after it hit it: one jump, and a small one after it. Under 0: it lies.
float jumpOf(float seconds) {
  float first = seconds / 0.42, second = (seconds - 0.42) / 0.2;
  if (first < 1.0) return 4.0 * first * (1.0 - first);
  return second < 1.0 ? 0.8 * second * (1.0 - second) : -1.0;
}

// Hail jumps off hard ground. Each cell of the picture has one stone after the other, and the mask says if it falls on land there.
bool isJumpingHail(vec2 u) {
  const vec2 CELL = vec2(15.0, 8.0);
  const float EVERY = 0.85;
  ivec2 own = ivec2(floor(u / CELL));
  for (int y = 0; y <= 2; y++) for (int x = -1; x <= 1; x++) {
    ivec2 cell = own + ivec2(x, y);
    float turn = uTime / EVERY + random(cell) * 9.0;
    int number = int(floor(turn));
    ivec2 stone = cell + ivec2(number * 31, number * 17);
    if (random(stone) > 0.6 * uHail) continue;
    float up = jumpOf(fract(turn) * EVERY);
    vec2 foot = (vec2(cell) + vec2(random(stone + 5), random(stone + 11))) * CELL;
    if (up < 0.0 || foot.y > BOTTOM) continue;
    vec4 mask = texelFetch(uMask, clamp(ivec2(foot * uScale), ivec2(0), textureSize(uMask, 0) - 1), 0);
    int kind = int(mask.r * 255.0 + 0.5);
    if (kind != ROCK && kind != GRASS && kind != SAND && kind != WETSAND && kind != PATH && kind != COBBLES) continue;
    float away = awayOf(mask.g);
    // Far away it is smaller than a pixel.
    float high = min(12.0, 7.5 / away) * (0.35 + 0.65 * random(stone + 23));
    if (high < 1.2) continue;
    float side = (1.4 * (random(stone + 37) - 0.5) + 0.8 * uSlant) * high * fract(turn) * EVERY / 0.6;
    if (length(u - foot - vec2(side, -high * up)) < mix(0.4, 0.8, clamp(0.8 / away, 0.0, 1.0))) return true;
  }
  return false;
}

// A cone of light from the lantern outward. It is only seen in the dark, and better in mist.
float beamInAir(vec2 u, vec4 line, vec3 look_) {
  if (look_.z <= 0.0) return 0.0;
  vec2 way = line.zw - line.xy;
  float length_ = max(1.0, length(way));
  vec2 to = way / length_;
  vec2 from = u - line.xy;
  float along = dot(from, to);
  if (along < 0.0 || along > length_) return 0.0;
  float share = along / length_;
  float half_ = mix(look_.x, look_.y, share);
  float side = abs(dot(from, vec2(to.y, -to.x))) / half_;
  float dust = 0.8 + 0.4 * noise(u / 17.0 - uTime * 0.2);
  return exp(-side * side * 2.2) * pow(1.0 - share, 1.3) * smoothstep(0.0, 0.02, share) * look_.z * dust;
}

void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), uSize.y - 1 - int(gl_FragCoord.y));
  vec2 u = (vec2(p) + 0.5) / uPixels;
  // Two tries on black and on white give the color and how much shows through.
  vec3 dark = vec3(0.0), bright = vec3(1.0);
  if (uRain > 0.0) { dark = rainAt(dark, u); bright = rainAt(bright, u); }
  if (uSnow > 0.0) { dark = snowAt(dark, u); bright = snowAt(bright, u); }
  if (uHail > 0.0) {
    dark = hailAt(dark, u);
    bright = hailAt(bright, u);
    if (isJumpingHail(u)) dark = bright = mix(vec3(1.0), vec3(0.5, 0.55, 0.7), uNight);
  }
  float hidden = 1.0 - clamp(bright.r - dark.r, 0.0, 1.0);
  float beam = 0.0;
  for (int i = 0; i < 2; i++) beam += beamInAir(u, uBeamLine[i], uBeamLook[i]);
  vec3 light = vec3(1.0, 0.93, 0.7) * beam * uNight;
  if (hidden <= 0.0 && beam <= 0.0 && uFlash <= 0.0) discard;
  color = vec4(mix(dark + light, vec3(1.0), uFlash), mix(hidden, 1.0, uFlash));
}
`;
