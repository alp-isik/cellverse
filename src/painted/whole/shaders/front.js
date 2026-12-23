// What lies before everything: the beams of a lighthouse in the air, rays of sun between trees, rain, snow, hail and the
// flash of a storm. It is laid over the finished picture: alpha is how much of the picture it hides.

import { FALLING_WEATHER } from "../../engine/shader-sky.js";
import { COMMON } from "./common.js";

export const FRONT = `${COMMON}
out vec4 color;
uniform float uSnow, uHail, uFlash;
${FALLING_WEATHER}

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
  if (uHail > 0.0) { dark = hailAt(dark, u); bright = hailAt(bright, u); }
  float hidden = 1.0 - clamp(bright.r - dark.r, 0.0, 1.0);
  float beam = 0.0;
  for (int i = 0; i < 2; i++) beam += beamInAir(u, uBeamLine[i], uBeamLook[i]);
  vec3 light = vec3(1.0, 0.93, 0.7) * beam * uNight;
  if (hidden <= 0.0 && beam <= 0.0 && uFlash <= 0.0) discard;
  color = vec4(mix(dark + light, vec3(1.0), uFlash), mix(hidden, 1.0, uFlash));
}
`;
