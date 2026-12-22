// A jet of water that falls from a spout into a stone basin. In the mask, the jet is a stream and the basin is water.

export const FOUNTAIN = `
// Where the jet falls into the basin, in units.
uniform vec2 uSpout;

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  ivec2 at = onArt(ivec2(u * uScale));
  float far = texelFetch(uMask, at, 0).g;
  bool isJet = materialAt(at) == STREAM;
  // In the frost the basin freezes from its rim, and the jet last of all.
  bool isIce = uIce > (isJet ? 0.72 : 0.12 + 0.5 * noise(u / vec2(4.0, 1.5)));
  if (isIce) {
    day = mix(vec3(0.6, 0.75, 0.88), vec3(0.95, 0.98, 1.0), noise(u * (isJet ? vec2(1.6, 0.5) : vec2(0.22, 1.3))));
    return lampLight(lightUp(day, 0.8, 0.0, far), day, u);
  }
  float ring = 0.0;
  if (isJet) {
    float run = noise(vec2(u.x * 2.2, (u.y - uTime * 30.0) * 0.5));
    day = mix(day * (0.8 + 0.3 * run), vec3(0.93, 0.98, 1.0), smoothstep(0.42, 0.72, run));
  } else {
    // Rings run out from the jet, flat like the basin.
    vec2 off = (u - uSpout) * vec2(1.0, 3.2);
    ring = sin(length(off) * 1.5 - uTime * 6.0) * exp(-length(off) * 0.06);
    float drops = uRain > 0.0 ? step(1.0 - 0.05 * uRain, random(ivec2(u * 2.0) + ivec2(int(uTime * 9.0) * 17))) : 0.0;
    day = day * (1.0 + 0.24 * ring) + 0.3 * drops;
  }
  vec3 c = lightUp(day, max(mean, 0.4), 0.0, far);
  c = mix(c, uBands[4], isJet ? 0.12 : 0.34 + 0.16 * ring);
  return lampLight(c, day, u);
}
`;
