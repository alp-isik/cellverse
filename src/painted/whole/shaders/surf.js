// Waves that run up a flat beach and wash back. The floor of the picture is one beach: the mask says how far each
// pixel is from the middle of the water line, out at sea (over 0) or up the sand, in "bottoms" (see floor.js). Every
// wave is another one: how far it comes, and the shape of its edge.

// The mask counts from -8 to 8, in 2 bytes.
export const SHORE_REACH = 8;
// A new wave starts this often, in seconds.
export const WAVE_SECONDS = 6.8;

// How loud the waves are now, from 0 to 1: they rush in, and hiss back over the sand. time: seconds of the day, like
// uTime in the shader.
export function getWash(time) {
  const age = (time / WAVE_SECONDS) % 1;
  const rush = Math.min(1, age * 5) * Math.max(0, 1 - age * 1.3);
  const hiss = 0.35 * Math.max(0, Math.sin(((age + 0.1) % 1) * Math.PI));
  return Math.min(1, rush + hiss);
}

// The same fixed random numbers and hills as in the shader (TOOLS in engine/shaders.js).
function getCellRandom(x, y) {
  let n = Math.imul(x + 32768, 1597334677) ^ Math.imul(y + 32768, 3812015801 | 0);
  n = Math.imul(n, 1597334677);
  n ^= n >>> 15;
  n = Math.imul(n, 2246822519 | 0);
  n ^= n >>> 13;
  return (n >>> 8) / 16777216;
}

function getHills(x, y) {
  const [column, row] = [Math.floor(x), Math.floor(y)];
  const soft = (t) => t * t * (3 - 2 * t);
  const [right, down] = [soft(x - column), soft(y - row)];
  const at = (i, j) => getCellRandom(column + i, row + j);
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * right;
  const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * right;
  return top + (bottom - top) * down;
}

// How far up the beach the water comes now at a place on the floor, for who runs away from it: like waveNow in the
// shader. Over 0 is out at sea, under 0 is up the sand. time: seconds of the day.
export function getWaterEdge(time, { across, away }, swell) {
  const now = Math.floor(time / WAVE_SECONDS);
  const edges = [0, 1, 2].map((i) => {
    const k = now - i;
    const age = time / WAVE_SECONDS - k;
    const size = (0.75 + 0.6 * getCellRandom(k, 3)) * (0.7 + 0.3 * swell);
    const lobes =
      (getHills(across * 0.9 + k * 7.3, away * 0.55 + k * 7.3) - 0.5) * 1.1 +
      (getHills(across * 3.1 + k * 3.1, away * 1.7 + k * 3.1) - 0.5) * 0.34;
    const rise = Math.min(1, Math.max(0, age / 0.9));
    const far = 6.5 + lobes * 1.4;
    const most = -1.15 * size - lobes * 1.1;
    const come = far + (most - far) * (1 - (1 - rise) ** 1.9);
    const back = Math.min(1, Math.max(0, (age - 0.95) / 0.95));
    return come + (1.1 + lobes * 0.3 - come) * back * back * (3 - 2 * back);
  });
  return Math.min(1.1, ...edges);
}

export const SURF = `
const float WAVE_SECONDS = ${WAVE_SECONDS};
// How far the waves come: about 1 on a calm day, 2 in a storm.
uniform float uSwell;
// The painted colors of the wet sand and of shallow water.
uniform vec3 uSand, uShallow;

// How the water of wave number k lies now: x is its edge (over 0 is out at sea), y its age from 0 to 1, z how far it
// is on its way back.
vec3 waveNow(float k, vec2 place) {
  float age = uTime / WAVE_SECONDS - k;
  float size = (0.75 + 0.6 * random(ivec2(int(k), 3))) * (0.7 + 0.3 * uSwell);
  float lobes = (noise(place * vec2(0.9, 0.55) + k * 7.3) - 0.5) * 1.1 + (noise(place * vec2(3.1, 1.7) + k * 3.1) - 0.5) * 0.34;
  float most = -1.15 * size - lobes * 1.1;
  // It comes in fast, slows down on the sand, waits a moment, and runs back.
  float rise = clamp(age / 0.9, 0.0, 1.0);
  float edge = mix(6.5 + lobes * 1.4, most, 1.0 - pow(1.0 - rise, 1.9));
  float back = clamp((age - 0.95) / 0.95, 0.0, 1.0);
  edge = mix(edge, 1.1 + lobes * 0.3, back * back * (3.0 - 2.0 * back));
  return vec3(edge, age, back);
}

// A net of foam: thin white threads around dark holes, like soap. More of it closes the holes.
// rough: how broken its threads are.
float netOfFoam(vec2 at, float amount, float rough) {
  at += 0.35 * (vec2(noise(at * 1.3), noise(at * 1.3 + 40.0)) - 0.5);
  ivec2 cell = ivec2(floor(at));
  float first = 9.0, second = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 other = cell + ivec2(x, y);
      vec2 point = vec2(other) + 0.15 + 0.7 * vec2(random(other), random(other + 57));
      float far = length(at - point);
      if (far < first) { second = first; first = far; } else if (far < second) second = far;
    }
  }
  float edge = second - first + rough;
  return 1.0 - smoothstep(0.05 + 0.4 * amount, 0.1 + 0.46 * amount, edge);
}

// The rolls of foam at the edge of a wave: round lumps, as big as the distance makes them. x: how deep the place lies in
// a lump (0 at its edge), y: how light it is there, because light comes from above.
vec2 lumpAt(vec2 u, vec2 place, float size, float turn) {
  // In this grid a lump is round on the screen, near and far.
  vec2 at = vec2(place.x, log(max(0.5, u.y - uLevel))) * (BOTTOM - uLevel) / size;
  ivec2 cell = ivec2(floor(at));
  vec2 best = vec2(0.0, 0.5);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 other = cell + ivec2(x, y);
      float own = random(other + 91);
      vec2 point = vec2(other) + 0.5 + 0.42 * vec2(sin(turn * (0.6 + own) + own * 40.0), cos(turn * (0.7 + 0.5 * own) + own * 70.0));
      vec2 from = (at - point) / (0.55 + 0.35 * own);
      float deep = 1.0 - length(from);
      if (deep > best.x) best = vec2(deep, 0.62 - 0.62 * from.y - 0.18 * from.x);
    }
  }
  return best;
}

vec3 mirrored(ivec2 p, vec2 u, float rough) {
  float down = u.y - uLevel;
  float wobble = (noise(vec2(u.x * 0.09, u.y * 0.8 - uTime * 0.7)) - 0.5) * rough * (2.0 + down * 0.08);
  vec2 q = vec2(u.x + wobble, uLevel - down * 0.92 - 1.0);
  if (q.y < 0.0) return uBands[0];
  ivec2 at = onArt(ivec2(q * uScale));
  vec4 mask = texelFetch(uMask, at, 0);
  if (int(mask.r * 255.0 + 0.5) == SKY) {
    // Rough water and sand mirror the light sky over the horizon more than the deep blue one, and the sun as a long
    // broken streak.
    vec2 low = vec2(q.x, mix(uLevel, q.y, 0.6));
    vec3 c = skyBand(low, p);
    if (uNight > 0.0 && uAurora > 0.0) c += auroraAt(low) * uAurora * 0.5;
    float streak = exp(-pow((q.x - uDisc.x) / (9.0 + down * 0.16), 2.0)) * smoothstep(0.35, 0.62, noise(vec2(u.x * 0.06, u.y * 0.55 - uTime * 0.25)));
    // The lower the sun, the more gold lies in it.
    vec3 gold = mix(uPathColor, vec3(1.0, 0.84, 0.56), uIsSun ? 0.55 : 0.0);
    return mix(c, gold, streak * min(1.0, uPower) * (0.55 + 0.45 * max(uLowSun, uNight)));
  }
  vec3 day = texelFetch(uPainting, at, 0).rgb;
  if (uSnowed > mask.b * 1.2) day = SNOW_LIGHT * 0.93;
  return lightUp(day, 0.42, 0.0, mask.g);
}

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  float away = floorAway(u.y);
  vec2 place = floorPlace(u.x, away);
  float near = clamp(1.0 / away, 0.0, 1.0);
  float shore = (more.r * 255.0 / 256.0 + more.g / 256.0 - 0.5) * ${SHORE_REACH * 2}.0;
  float gust = windAt(u.x);

  // Foam is lumps and bubbles. Far away they are too small to see.
  vec2 spot = place * vec2(26.0, 46.0) + vec2(uTime * 0.12, -uTime * 0.3);
  float lumps = noise(spot) * 0.55 + noise(spot * 2.3 + 11.0) * 0.45;
  lumps = mix(0.5, lumps, smoothstep(0.06, 0.4, near));

  // The waves that are on the beach now, the newest last.
  float now = floor(uTime / WAVE_SECONDS);
  float depth = shore - 1.1, foam = 0.0, edgeFoam = 0.0, sinceDry = 9.0, shadeUnder = 0.0, edgeShade = 0.6;
  vec2 lump = lumpAt(u, place, 7.0, uTime);
  for (int i = 2; i >= 0; i--) {
    vec3 wave = waveNow(now - float(i), place);
    float behind = shore - wave.x;
    depth = max(depth, behind);
    if (behind > 0.0) {
      float young = 1.0 - smoothstep(0.5, 2.3, wave.y);
      // Behind its edge the foam opens into a net, and dissolves.
      float amount = young * exp(-behind * (0.34 + 0.4 * wave.y)) * (0.8 + 0.25 * uSwell);
      foam = max(foam, amount);
      // At its edge the foam stands up in lumps. It is high out in the surf, and only a seam when it runs back.
      float high = (0.07 + 0.3 * smoothstep(0.6, 5.0, wave.x)) * (0.55 + 0.9 * noise(place * 3.0 + wave.y)) * (1.0 - 0.8 * wave.z);
      float roll = behind - 0.05 * lump.x;
      float isRoll = (1.0 - step(high * (0.6 + 0.75 * lump.x), roll)) * (1.0 - smoothstep(0.35, 0.7, wave.z)) * (1.0 - smoothstep(4.4, 6.0, wave.x));
      if (isRoll > edgeFoam) { edgeFoam = isRoll; edgeShade = lump.y; }
      sinceDry = 0.0;
    } else {
      shadeUnder = max(shadeUnder, 1.0 - smoothstep(0.0, 0.07, -behind));
      if (wave.z > 0.0) sinceDry = min(sinceDry, wave.z * WAVE_SECONDS * 0.6 * clamp(-behind, 0.0, 1.0) + 0.2);
      else if (wave.y > 1.9) sinceDry = min(sinceDry, 4.0 + 8.0 * (wave.y - 1.9));
    }
  }

  // The sand under it. It is dark and shines where a wave was.
  float highest = -2.0 - 0.9 * (noise(place * vec2(0.6, 0.4) + 5.0) - 0.5);
  float wet = smoothstep(highest - 0.12, highest + 0.25, shore);
  // Under the painted sea there is no painted sand: there it goes on in one color.
  bool isSea = materialAt(onArt(ivec2(u * uScale))) == WATER;
  vec3 sand = isSea ? uSand : mix(day, uSand, smoothstep(-1.2, -0.1, shore));
  if (uSnowed > 0.0) {
    float patches = noise(place * 1.6) * 0.6 + noise(place * 6.0) * 0.4;
    if (wet < 0.5 && patches < uSnowed * 1.25) sand = snowColor(0.5 + 0.3 * patches, 0.5, 0.0);
  }
  vec3 c = lightUp(sand, mean, 0.0, 1.0);
  float grazing = 0.44 + 0.4 * (1.0 - smoothstep(0.0, 0.8, near));
  vec3 mirror = mirrored(p, u, 0.25);
  float shine = wet * (0.4 + 0.6 * exp(-sinceDry * 0.22));
  // The wet sand lies in long flat ripples: some of them show the sand, others the sky.
  float band = noise(vec2(u.x * 0.016 + 3.0, u.y * mix(1.6, 0.42, near))) * 0.65 + noise(vec2(u.x * 0.05, u.y * mix(3.2, 0.95, near) + 9.0)) * 0.35;
  float flat_ = smoothstep(0.34, 0.6, band);
  c = mix(c, c * vec3(1.06, 1.0, 0.97), wet);
  c = mix(c, mirror * 1.06 + 0.02, shine * grazing * (0.45 + 0.8 * flat_));
  c *= 1.0 - 0.3 * shadeUnder * (1.0 - step(0.0001, depth));

  if (depth > 0.0) {
    // Thin water shows the sand, deep water is blue green. Light runs through it.
    vec3 deepColor = isSea ? mix(uShallow, day, smoothstep(0.8, 3.6, shore)) : uShallow;
    float thick = 1.0 - exp(-depth * 1.15);
    vec2 drift = vec2(uTime * 0.05, uTime * 0.11);
    float ripple = noise(place * vec2(5.0, 14.0) + drift * 4.0) * 0.6 + noise(place * vec2(13.0, 31.0) - drift * 7.0) * 0.4 - 0.5;
    ripple *= smoothstep(0.04, 0.4, near);
    float net = netOfFoam(place * vec2(3.2, 5.2) + drift, 0.0, 0.0);
    vec3 water = mix(sand * vec3(0.78, 0.94, 0.96), mix(uShallow * 1.2, deepColor, smoothstep(0.8, 5.0, depth)), thick);
    water *= 1.0 + ripple * 0.3;
    // Low swells far out, one behind the other.
    float swell = sin(shore * 2.4 + uTime * 0.95 + 2.5 * noise(place * vec2(0.35, 0.2)));
    water *= 1.0 + 0.1 * swell * smoothstep(3.0, 7.0, depth) * smoothstep(0.02, 0.12, near);
    water += vec3(0.1, 0.12, 0.09) * net * (1.0 - smoothstep(0.0, 2.6, depth)) * (1.0 - uNight) * (1.0 - uCover);
    vec3 lit = lightUp(water, 0.45, 0.0, 1.0);
    float dark = 0.08 + 0.42 * (1.0 - smoothstep(0.0, 0.4, near)) + 0.25 * uNight + 0.2 * uLowSun;
    lit = mix(lit, mirrored(p, u, 1.0 + gust), dark * (0.55 + 0.45 * clamp(ripple + 0.6, 0.0, 1.0)) * 0.6);
    // The path of the sun or the moon: broken gold, wider toward us.
    float half_ = 12.0 + 60.0 * near;
    float zone = exp(-pow((u.x - uDisc.x) / half_, 2.0));
    // The sparks are small far away. Their size changes in steps, or they would lie in slanted lines.
    float small = exp2(floor(log2(away) + 0.5));
    float spark = noise(vec2(u.x * 0.2 * small, u.y * 0.75 * small - uTime * 0.8));
    lit = mix(lit, uPathColor, smoothstep(0.8 - 0.38 * zone, 0.92 - 0.3 * zone, spark) * zone * min(1.0, uPower * 1.2) * (0.35 + 0.65 * max(uLowSun, uNight)));
    c = mix(c, lit, smoothstep(0.0, 0.06, depth) * (0.35 + 0.65 * thick));
    // The foam, lit like snow, a bit blue in its own shade.
    float netAmount = clamp(foam * 1.15, 0.0, 1.0);
    float lace = netOfFoam(place * vec2(2.4, 3.9) + drift * 0.6, netAmount * 0.72, (lumps - 0.5) * 0.5);
    float islands = smoothstep(0.74 - 0.5 * netAmount, 0.8 - 0.48 * netAmount, noise(place * vec2(2.6, 5.0) - drift) * 0.75 + lumps * 0.25);
    float white = max(edgeFoam, lace * smoothstep(0.03, 0.3, netAmount) * max(islands, 0.55 * netAmount));
    // Small white horses out at sea when the wind is strong.
    float caps = smoothstep(0.93 - 0.12 * gust, 0.97 - 0.1 * gust, noise(place * vec2(1.3, 3.4) + vec2(0.0, uTime * 0.12))) * smoothstep(3.0, 6.0, depth) * noise(place * vec2(9.0, 22.0));
    // Thin broken lines on the tops of the swells that come in.
    float crest = smoothstep(0.86, 0.97, swell) * smoothstep(2.2, 3.6, shore) * step(0.52, 0.6 * noise(vec2(place.x * 3.0 + uTime * 0.1, shore * 2.0)) + 0.4 * noise(vec2(place.x * 24.0, shore * 9.0))) * smoothstep(0.05, 0.12, near);
    white = max(white, max(caps, crest * 0.9));
    vec3 foamDay = mix(vec3(0.62, 0.77, 0.9), vec3(1.0, 0.99, 0.97), smoothstep(0.28, 0.56, lumps));
    if (edgeFoam > 0.5) foamDay = mix(vec3(0.66, 0.74, 0.9), vec3(1.0, 0.985, 0.95), smoothstep(0.12, 0.62, edgeShade));
    c = mix(c, lightUp(foamDay, 0.85, 0.0, 1.0), clamp(white, 0.0, 1.0) * 0.96);
  }
  if (uRain > 0.0) c = mix(c, vec3(0.85, 0.9, 0.95) * (1.0 - 0.7 * uNight), step(1.0 - 0.012 * uRain, random(ivec2(u * 1.5) + ivec2(int(uTime * 9.0) * 17))) * 0.4);
  return c;
}
`;
