// The styles of the dots to choose from: ?style=1 to 4. Without it: the one of the app.
import { DOT_STYLE as OF_THE_APP } from "../../src/globe/dot-style.js?real";

export { SPREAD } from "../../src/globe/dot-style.js?real";

const HEAD = "vec4 dotAt(float away, float pixel, float day, float glow, vec3 tint) {";

const STYLES = {
  1: OF_THE_APP,
  // A thin ring with a tiny core, like a lens.
  2: `${HEAD}
  float core = 1.0 - smoothstep(0.45 - 0.6 * pixel, 0.45 + 0.6 * pixel, away);
  float width = max(0.14, 0.5 * pixel);
  float ring = 1.0 - smoothstep(width - 0.6 * pixel, width + 0.6 * pixel, abs(away - 1.35));
  float inside = 0.25 * (1.0 - smoothstep(1.35 - pixel, 1.35 + pixel, away));
  return vec4(tint, 1.0) * max(core, max(0.95 * ring, inside));
}`,
  // Only a soft pool of light on the ground, brighter in the middle.
  3: `${HEAD}
  float pool = exp(-away * away * 0.75) + 0.3 * glow * pow(max(0.0, 1.0 - away / 4.5), 2.0);
  vec4 light = vec4(tint, 1.0) * min(1.0, pool);
  light.a *= mix(0.6, 1.0, day);
  return light;
}`,
  // A bead set in the ground: lighter in its middle, in a thin dark seam.
  4: `${HEAD}
  float bead = 1.0 - smoothstep(1.0 - 0.6 * pixel, 1.0 + 0.6 * pixel, away);
  vec3 heart = mix(tint, vec3(1.0), 0.45 * (1.0 - smoothstep(0.0, 0.75, away)));
  float seam = 0.5 * (1.0 - smoothstep(1.0, 1.7, away));
  float halo = glow * pow(max(0.0, 1.0 - away / mix(2.4, 4.5, glow)), 2.4) * smoothstep(1.0, 1.9, away);
  vec4 ground = vec4(tint, mix(0.3, 1.0, day)) * halo * mix(0.5, 0.45, day);
  ground = ground * (1.0 - seam) + vec4(0.0, 0.0, 0.0, seam);
  return mix(ground, vec4(heart, 1.0), bead);
}`,
};

export const DOT_STYLE = STYLES[new URLSearchParams(location.search).get("style")] ?? OF_THE_APP;
