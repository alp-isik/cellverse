// Waves that roll in, one row of foam behind the other, run up a flat beach and wash back. The floor of the picture is
// one beach: the mask says how far each pixel is from the middle of the water line, out at sea (over 0) or up the sand,
// in "bottoms" (see floor.js). Every wave is another one: how far it comes, and the shape of its edge.

// From this openness of the sea on, the waves of an ocean reach the coast (see place/waves.js): Sydney has 0.91 and Biarritz
// 0.78, but Tel Aviv, at the end of the whole Mediterranean, 0.5.
export const OPEN_OCEAN = 0.7;

// The mask counts from -12 to 12, in 2 bytes.
const SHORE_REACH = 12;
// A new wave reaches the shore this often, in seconds.
export const WAVE_SECONDS = 7.4;
// So many waves are on their way to the shore at once.
const COMING = 4;
// How far out a wave is some seconds before it reaches the shore: in deeper water it is faster.
const NEAR_SPEED = 0.24;
const SPEED_GAIN = 0.011;
// It runs up the sand for this long, and drains back slowly from the first to the second of these times, in seconds.
const RISE = 2.5;
const BACK = [2.6, 9.8];

// The clock of the waves: small ones come faster one after the other. openSea: from 0 to 1.
export function getWaveTime(time, openSea) {
  return time * (1 + 0.9 * Math.max(0, 1 - openSea / OPEN_OCEAN));
}

// How far the waves of a swell run up the sand, as a share of the ones of an open sea.
const CALM = 0.9;
const getRunUp = (swell) => (swell < CALM ? 0.03 + (0.94 * swell) / CALM : 0.7 + 0.3 * swell);

// How far out the edge of a wave is, some seconds before it reaches the shore.
export function getWayOut(seconds) {
  return seconds * (NEAR_SPEED + SPEED_GAIN * seconds);
}

// How loud the waves are now, from 0 to 1: they rush in, and hiss back over the sand. time: seconds of the day, like
// uTime in the shader.
export function getWash(time) {
  const age = (time / WAVE_SECONDS) % 1;
  const rush = Math.min(1, age * 5) * Math.max(0, 1 - age * 1.3);
  const hiss = 0.35 * Math.max(0, Math.sin(((age + 0.1) % 1) * Math.PI));
  return Math.min(1, rush + hiss);
}

// The same fixed random numbers and hills as in the shader (TOOLS in engine/shader-tools.js).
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
  const [along, out] = [(across + away) * 0.7, (away - across) * 0.7];
  const runUp = getRunUp(swell);
  const edges = [1, 0, -1].map((i) => {
    const k = now + i;
    const seconds = time - k * WAVE_SECONDS;
    const size = (0.75 + 0.6 * getCellRandom(k, 3)) * runUp;
    const lobes =
      Math.min(1, 0.3 + runUp) *
      ((getHills(along * 0.8 + k * 7.3, out * 0.15 + k * 7.3) - 0.5) * 1.2 +
        (getHills(along * 2.9 + k * 3.1, out * 0.4 + k * 3.1) - 0.5) * 0.3);
    if (seconds < 0) {
      return getWayOut(-seconds) + lobes * 0.5;
    }
    const rise = Math.min(1, seconds / RISE);
    const most = -1 * size - lobes * 0.9;
    const come = lobes * 0.5 + (most - lobes * 0.5) * (1 - (1 - rise) ** 1.7);
    const back = Math.min(1, Math.max(0, (seconds - BACK[0]) / (BACK[1] - BACK[0])));
    const low = most + (1.1 + lobes * 0.3 - most) * Math.min(1, runUp + 0.1);
    return come + (low - come) * back * back * (3 - 2 * back);
  });
  return Math.min(1.1, ...edges);
}

export const SURF = `
const float WAVE_SECONDS = ${WAVE_SECONDS};
// How far the waves come: about 1 on a calm day, 2 in a storm.
uniform float uSwell;
// The clock of the waves (see getWaveTime): small ones come faster.
uniform float uWaveTime;
// The number of the last big wave, and how much foam it brings (see big-wave.js).
uniform vec2 uBigWave;
// The painted colors of the wet sand and of shallow water.
uniform vec3 uSand, uShallow;

float runUp() {
  return uSwell < ${CALM} ? 0.03 + 0.94 * uSwell / ${CALM} : 0.7 + 0.3 * uSwell;
}
// Where wave number k is now: x is its edge (over 0 is out at sea), y the seconds since it reached the shore (under 0 on
// its way in), z how far it is on its way back, w the highest line that it reaches on the sand.
vec4 waveNow(float k, vec2 place) {
  float seconds = uWaveTime - k * WAVE_SECONDS;
  float size = (0.75 + 0.6 * random(ivec2(int(k), 3))) * runUp();
  // The shore runs away from us to the right. The bays of an edge change along it, and hardly on the way out: else the
  // edge would fold over itself.
  vec2 line = vec2(place.x + place.y, place.y - place.x) * 0.7;
  float lobes = min(1.0, 0.3 + runUp()) * ((noise(line * vec2(0.8, 0.15) + k * 7.3) - 0.5) * 1.2 + (noise(line * vec2(2.9, 0.4) + k * 3.1) - 0.5) * 0.3);
  if (seconds < 0.0) return vec4(-seconds * (${NEAR_SPEED} - ${SPEED_GAIN} * seconds) + lobes * 0.5, seconds, 0.0, 0.0);
  // It comes in fast, slows down on the sand, waits a moment, and runs back.
  float rise = clamp(seconds / ${RISE}, 0.0, 1.0);
  float most = -size - lobes * 0.9;
  float edge = mix(lobes * 0.5, most, 1.0 - pow(1.0 - rise, 1.7));
  float back = smoothstep(${BACK[0]}, ${BACK[1]}, seconds);
  // A small wave leaves the sand under it no time to dry.
  float low = mix(most, 1.1 + lobes * 0.3, min(1.0, runUp() + 0.1));
  return vec4(mix(edge, low, back), seconds, back, most);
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
  // No lump is a ball.
  at += 0.5 * (vec2(noise(at * 2.3), noise(at * 2.3 + 30.0)) - 0.5);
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

// The sky, the sun and the land upside down. land: how clear the land is in it.
vec3 mirrored(ivec2 p, vec2 u, float rough, float land) {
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
  return mix(skyBand(vec2(q.x, uLevel), p), lightUp(day, 0.42, 0.0, mask.g), land);
}

// The sea of the cold months is grey green, not turquoise.
vec3 inWinter(vec3 sea) { return mix(sea, lightness(sea) * vec3(0.66, 0.9, 0.96), 0.72 * uWinter); }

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

  float now = floor(uWaveTime / WAVE_SECONDS);
  float depth = shore - 1.1, foam = 0.0, edgeFoam = 0.0, sinceDry = 9.0, shadeUnder = 0.0, edgeShade = 0.6;
  // How the light changes on the slopes of the waves: over 0 is lighter.
  float slope = 0.0, thin = 0.0, calm = 1.0 - min(1.0, uSwell / 0.8);
  vec2 lump = lumpAt(u, place, 7.0, uTime);
  // The oldest wave first: the newer one lies over it.
  for (int i = -2; i <= ${COMING}; i++) {
    vec4 wave = waveNow(now + float(i), place);
    float behind = shore - wave.x;
    bool isOut = wave.y < 0.0;
    // How much of it runs up the sand already, and does not roll in any more. All of it changes softly, or the whole sea
    // would jump when a wave arrives.
    float landed = smoothstep(-1.6, 1.0, wave.y);
    float out_ = max(0.0, wave.x);
    // Far out only some of its crest breaks, near the shore all of it.
    float breaks = 1.0;
    float big = abs(now + float(i) - uBigWave.x) < 0.5 ? uBigWave.y * (1.0 - smoothstep(150.0, 330.0, u.x)) : 0.0;
    if (landed < 1.0) {
      float open = noise(place * vec2(0.42, 0.3) + (now + float(i)) * 5.7) * 0.7 + noise(place * vec2(2.1, 1.3) + (now + float(i)) * 2.3) * 0.3;
      breaks = smoothstep(0.1, 0.24, open - 0.05 - 0.072 * out_ + 0.16 * (uSwell - 1.0) + big - 0.5 * calm * smoothstep(0.05, 0.7, out_));
      breaks = mix(breaks, 1.0, landed);
      // The swell under it: a dark steep face toward the shore, light shines through its top, and a soft back.
      float long_ = 0.5 + 0.16 * out_;
      float face = smoothstep(-long_, -0.1 * long_, behind) * (1.0 - smoothstep(-0.1 * long_, 0.05, behind));
      float top = smoothstep(-0.3 * long_, 0.0, behind) * (1.0 - smoothstep(0.0, 0.55 * long_, behind));
      float back = smoothstep(0.1 * long_, 0.7 * long_, behind) * (1.0 - smoothstep(0.7 * long_, 1.7 * long_, behind));
      float far = 1.0 - smoothstep(8.0, 11.0, wave.x);
      slope += (0.18 * top - 0.3 * face * (1.0 - 0.5 * top) + 0.05 * back) * far * (1.0 - 0.75 * calm) * (1.0 - landed);
      thin = max(thin, top * far * (1.0 - 0.6 * breaks) * (1.0 - 0.8 * calm) * (1.0 - landed));
    }
    depth = max(depth, behind);
    if (behind > 0.0) {
      // Behind its edge the foam opens into a net, and dissolves.
      float young = mix(0.72, 0.9 - 0.9 * smoothstep(2.0, 9.0, wave.y), landed);
      float amount = young * exp(-behind * mix(0.75, 0.34 + 0.09 * max(0.0, wave.y), landed)) * (0.8 + 0.25 * uSwell) * breaks * (1.0 - 0.68 * calm);
      foam = max(foam, amount);
      // At its edge the foam stands up in lumps. It is high out in the surf, and only a seam when it runs back.
      float high = (0.1 + 0.07 * min(out_, 5.0)) * (0.5 + 1.0 * noise(place * vec2(2.2, 1.4) + wave.x * 0.4)) * (1.0 - 0.8 * wave.z) * breaks * (0.8 + 0.25 * uSwell) * (1.0 + 0.8 * big) * (1.0 - 0.62 * calm);
      float roll = behind - 0.05 * lump.x;
      float isRoll = step(0.12, breaks) * (1.0 - step(high * (0.6 + 0.75 * lump.x), roll)) * (1.0 - smoothstep(0.35, 0.7, wave.z));
      if (isRoll > edgeFoam) { edgeFoam = isRoll; edgeShade = lump.y; }
      sinceDry = min(sinceDry, 6.0 * (1.0 - landed));
    } else if (!isOut) {
      shadeUnder = max(shadeUnder, (1.0 - smoothstep(0.0, 0.07, -behind)) * smoothstep(0.0, 0.5, wave.y));
      // Only the sand that this wave reached is wet from it. It dries on until the wave is forgotten.
      float reached = wave.z > 0.0 ? smoothstep(-0.04, 0.14, shore - wave.w) * (1.0 - smoothstep(8.0, 3.0 * WAVE_SECONDS, wave.y)) : 0.0;
      sinceDry = min(sinceDry, mix(9.0, wave.z * 4.0 * clamp(-behind, 0.0, 1.0) + 0.2, reached));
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
  vec3 mirror = mirrored(p, u, 0.25, 0.12);
  float shine = wet * (0.4 + 0.6 * exp(-sinceDry * 0.22));
  // The film of water on the sand is thicker in some wide, flat hollows. They lie on the beach as we see it from here, and
  // have no edges: rows of them across the picture would look like planks.
  float hollow = noise(place * vec2(0.9, 1.5) + 3.0) * 0.62 + noise(place * vec2(2.3, 4.1) + 9.0) * 0.28 + noise(place * vec2(6.0, 13.0)) * 0.1;
  float film = smoothstep(0.15, 0.85, hollow);
  c = mix(c, c * vec3(1.06, 1.0, 0.97), wet);
  c = mix(c, mirror * 1.06 + 0.02, shine * grazing * (0.72 + 0.5 * film));
  c *= 1.0 - 0.2 * shadeUnder * (1.0 - step(0.0001, depth));

  if (depth > 0.0) {
    // Thin water shows the sand, deep water is blue green. Light runs through it.
    vec3 shallow = inWinter(uShallow);
    vec3 deepColor = isSea ? mix(shallow, inWinter(day), smoothstep(0.8, 3.6, shore)) : shallow;
    float thick = 1.0 - exp(-depth * 1.15);
    vec2 drift = vec2(uTime * 0.05, uTime * 0.11);
    float ripple = noise(place * vec2(5.0, 14.0) + drift * 4.0) * 0.6 + noise(place * vec2(13.0, 31.0) - drift * 7.0) * 0.4 - 0.5;
    ripple *= smoothstep(0.04, 0.4, near);
    float net = netOfFoam(place * vec2(3.2, 5.2) + drift, 0.0, 0.0);
    vec3 water = mix(sand * vec3(0.78, 0.94, 0.96), mix(shallow * 1.2, deepColor, smoothstep(0.8, 5.0, depth)), thick);
    water *= 1.0 + ripple * 0.3;
    // The waves that come in: light and shade on their slopes, and light through their thin tops.
    float seen = smoothstep(0.02, 0.1, near) * smoothstep(0.1, 0.8, depth);
    water *= 1.0 + slope * seen;
    water = mix(water, shallow * vec3(0.95, 1.18, 1.0), 0.45 * thin * seen);
    water += vec3(0.1, 0.12, 0.09) * net * (1.0 - smoothstep(0.0, 2.6, depth)) * (1.0 - uNight) * (1.0 - uCover);
    vec3 lit = lightUp(water, 0.45, 0.0, 1.0);
    float dark = 0.08 + 0.42 * (1.0 - smoothstep(0.0, 0.4, near)) + 0.25 * uNight + 0.2 * uLowSun;
    lit = mix(lit, mirrored(p, u, 1.0 + gust, 1.0), dark * (0.55 + 0.45 * clamp(ripple + 0.6, 0.0, 1.0)) * 0.6);
    lit = underClouds(lit);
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
    float lace = netOfFoam(place * vec2(2.4, 3.9) + drift * 0.6, netAmount * 0.6, (lumps - 0.5) * 0.5);
    float islands = smoothstep(0.74 - 0.5 * netAmount, 0.8 - 0.48 * netAmount, noise(place * vec2(2.6, 5.0) - drift) * 0.75 + lumps * 0.25);
    float white = max(edgeFoam, lace * smoothstep(0.03, 0.3, netAmount) * max(islands, 0.55 * netAmount));
    // Small white horses out at sea when the wind is strong.
    float caps = smoothstep(0.93 - 0.12 * gust, 0.97 - 0.1 * gust, noise(place * vec2(1.3, 3.4) + vec2(0.0, uTime * 0.12))) * smoothstep(3.0, 6.0, depth) * noise(place * vec2(9.0, 22.0)) * smoothstep(0.04, 0.12, near);
    white = max(white, caps);
    vec3 foamDay = mix(vec3(0.62, 0.77, 0.9), vec3(1.0, 0.99, 0.97), smoothstep(0.28, 0.56, lumps));
    if (edgeFoam > 0.5) foamDay = mix(vec3(0.66, 0.74, 0.9), vec3(1.0, 0.985, 0.95), floor(4.0 * smoothstep(0.1, 0.55, edgeShade + 0.35 * (lumps - 0.5)) + 0.5) / 4.0);
    c = mix(c, underClouds(lightUp(foamDay, 0.85, 0.0, 1.0)), clamp(white, 0.0, 1.0) * 0.96);
  }
  if (uRain > 0.0) c = mix(c, vec3(0.85, 0.9, 0.95) * (1.0 - 0.7 * uNight), step(1.0 - 0.012 * uRain, random(ivec2(u * 1.5) + ivec2(int(uTime * 9.0) * 17))) * 0.4);
  return c;
}
`;
