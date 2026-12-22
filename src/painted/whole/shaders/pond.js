// Still water that lies open to the sky: a water hole on a plain, a flooded rice field. It mirrors the sky, and it dries up
// with the season: under it lies the painting of the dry season. In the mask, a pixel of it says when it dries (green, 1
// is never). In a cold land it freezes from its shore.

export const POND = `
// The mirror: the row where we look level, how many rows up in the picture it goes for one row down, and how much of what
// stands behind the water shows in it (0 is only the sky).
uniform vec3 uMirror;
// How much of the sky in it the fog hides, for a river that lies far below us.
uniform float uFogMirror;
// How much of the painted color of the water stays under the mirror, from 0 to 1: for a bright salt lake.
uniform float uOwnWater;
// How many clouds are in the sky, from 0 to 1, and how far they went.
uniform vec2 uPuffs;
uniform vec3 uCloudMiddle, uCloudLight;

// Small rings where drops fall. Each cell has one, at its own moment.
float dropsAt(vec2 u, float near) {
  if (uRain <= 0.0) return 0.0;
  float size = mix(3.5, 11.0, near);
  vec2 at = vec2(u.x, u.y * 2.4) / size;
  ivec2 cell = ivec2(floor(at));
  float turn = uTime * 1.5 + random(cell) * 7.0;
  int number = int(floor(turn));
  if (random(cell + ivec2(number * 31, number * 17)) > 0.75 * uRain) return 0.0;
  vec2 middle = vec2(cell) + 0.3 + 0.4 * vec2(random(cell + number), random(cell - number));
  float age = fract(turn), away = length(at - middle);
  return (1.0 - smoothstep(0.05, 0.11, abs(away - 0.32 * age))) * (1.0 - age);
}

// What the water shows at a place of the picture that lies this many units to the side.
vec3 pondMirror(ivec2 p, vec2 u, vec2 push) {
  vec2 q = vec2(u.x + push.x, uMirror.x - (u.y - uMirror.x + push.y) * uMirror.y);
  if (uMirror.z > 0.0) {
    ivec2 at = onArt(ivec2(q * uScale));
    vec4 mask = texelFetch(uMask, at, 0);
    // What is near stands before the water, not behind it.
    if (int(mask.r * 255.0 + 0.5) != SKY && mask.g > 0.6) {
      return mix(skyBand(q, p), airOver(lightUp(texelFetch(uPainting, at, 0).rgb, 0.42, 0.0, mask.g), mask.g, q), uMirror.z);
    }
  }
  q.y = max(0.0, q.y);
  vec3 c = skyBand(q, p);
  // Clouds drift through it.
  vec2 cloud = vec2((q.x - uPuffs.y) / 74.0, u.y / 27.0);
  float puff = noise(cloud) * 0.62 + noise(cloud * 2.7 + 7.0) * 0.26 + noise(cloud * 6.0) * 0.12;
  float full = smoothstep(0.6 - 0.28 * uPuffs.x, 0.8 - 0.24 * uPuffs.x, puff);
  c = mix(c, mix(uCloudMiddle, uCloudLight, smoothstep(0.6, 0.85, puff)), 0.62 * full * (1.0 - uCover) * (1.0 - 0.75 * uNight));
  c = mix(c, uGlow, shineAt(q) * (1.0 - 0.5 * uNight));
  // Where a row of water shows only a bit of sky, the sun is a long path of broken light.
  vec2 off = (q - uDisc.xy) / vec2(uDisc.z * 0.9, uDisc.z * 1.7 * uMirror.y);
  float broken = mix(smoothstep(0.35, 0.7, noise(vec2(u.x * 0.09, u.y * 0.8 - uTime * 0.6))), 1.0, uMirror.y);
  return mix(c, uIsSun ? uSun : uPathColor, broken * (1.0 - smoothstep(0.5, 1.2, length(off))) * (1.0 - uCover) * (uIsSun ? 0.95 : 0.7));
}

// A frozen lake: clear blue ice with white cracks, and thin snow that the wind laid in patches.
vec3 frozenAt(ivec2 p, vec2 u, float far) {
  vec2 place = floorPlace(u.x, awayOf(far));
  float crack = abs(noise(place * vec2(0.9, 1.7) + 3.0) - 0.5) + 0.6 * abs(noise(place * vec2(3.1, 4.3)) - 0.5);
  float patch_ = 0.65 * noise(place * vec2(0.5, 1.4) + 9.0) + 0.35 * noise(place * vec2(2.4, 5.0));
  vec3 ice = mix(vec3(0.42, 0.68, 0.82), vec3(0.66, 0.84, 0.92), noise(place * vec2(1.3, 2.2) + 20.0));
  ice = mix(ice, vec3(0.93, 0.98, 1.0), max(0.7 * (1.0 - smoothstep(0.015, 0.06, crack)), smoothstep(0.5, 0.56, patch_)));
  vec3 c = lightUp(ice, 0.74, 0.0, far);
  return lampLight(mix(c, skyBand(vec2(u.x, max(0.0, uMirror.x - 20.0)), p), 0.14), ice, u);
}

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  ivec2 at = onArt(ivec2(u * uScale));
  float away = floorAway(u.y), near = clamp(1.0 / away, 0.0, 1.0);
  if (uHasBare && uFallen > more.g) {
    vec3 ground = texelFetch(uBare, at, 0).rgb * (1.0 - 0.22 * uRain);
    float around = lightness(textureLod(uBare, (vec2(at) + 0.5) / (vec2(640.0, 360.0) * uScale), uFine ? 4.6 : 3.3).rgb);
    return lampLight(lightUp(ground, around, 0.0, depthOf(away)), ground, u);
  }
  if (uIce > 0.0 && uIce > 0.1 + 0.8 * noise(vec2(u.x / 34.0, u.y / 5.0)) * (0.4 + 0.6 * smoothstep(0.0, 30.0, u.y - uLevel))) return frozenAt(p, u, depthOf(away));
  float gust = windAt(u.x);
  // Small waves in flat rows run with the wind. In a calm moment the water is a mirror.
  float wave = noise(vec2(u.x * mix(0.16, 0.05, near) - uTime * 0.5, u.y * mix(1.9, 0.75, near) + uTime * 0.25));
  float fine = noise(vec2(u.x * mix(0.4, 0.13, near) - uTime * 0.9, u.y * mix(3.4, 1.6, near) - uTime * 0.3));
  float ripple = wave * 0.6 + fine * 0.4 - 0.5;
  float rough = 0.25 + gust;
  float drop = dropsAt(u, near);
  vec2 push = vec2(ripple * 9.0, ripple * 5.0) * rough + drop * 3.0;
  vec3 mirror = mix(pondMirror(p, u, push), uMist, uFog * uFogMirror);
  vec3 c = lightUp(day * (0.92 + 0.35 * ripple * rough), mean, 0.0, depthOf(away));
  // We look into the water near us, and over it far away.
  c = mix(c, mirror, mix(0.86, 0.66, smoothstep(0.1, 0.9, near)) * (1.0 - uOwnWater));
  c = mix(c, uBands[6], 0.3 * smoothstep(0.16, 0.3, ripple) * min(1.0, rough));
  // What stands in the water or at its edge has a dark foot in it.
  float foot = 0.0;
  for (int i = 1; i <= 3; i++) {
    ivec2 over = onArt(at - ivec2(int(ripple * 3.0), int(float(i) * (0.5 + 0.7 * near) * uScale)));
    if (materialAt(over) != WATER) foot = max(foot, 1.0 - 0.28 * float(i));
  }
  c = mix(c, c * vec3(0.5, 0.66, 0.5), foot * 0.6);
  c = mix(c, uBands[5], drop * 0.6);
  return lampLight(c, day, u);
}
`;
