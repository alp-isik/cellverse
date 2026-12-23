// The clouds of all painted views, as real shapes in the air. CLOUD_SHAPES makes a block of noise once. CLOUDS walks through
// the air behind each painted pixel and finds the heaps of fair weather and the thin clouds high up. CLOUDS_OVER gives them
// the colors of the hour in the picture itself. cloud-maker.js runs them. The covered sky is deckOver in shader-sky.js.
// Places are in kilometers: x to the right, y up, z away from us.

// How many painted pixels of the sky make a unit (GRAIN in shader-tools.js).
export const CLOUD_GRAIN = 1.25;
// The block of noise is so many points long on each side, and starts again after that.
export const SHAPE_SIZE = 96;

// One slice of the block. Red: round heaps on heaps, for the body of a cloud. Green: the same, smaller. Blue and alpha: soft
// noise, for where clouds are and for thin ones.
export const CLOUD_SHAPES = `#version 300 es
precision highp float;
precision highp int;
uniform float uSlice;
out vec4 color;
vec3 random3(ivec3 at, int salt) {
  uvec3 q = uvec3(at + salt * 101 + 4096) * uvec3(1597334673u, 3812015801u, 2798796415u);
  uint n = (q.x ^ q.y ^ q.z) * 1597334673u;
  uvec3 all = n * uvec3(1597334673u, 3812015801u, 2798796415u);
  return vec3(all >> 8) / 16777216.0;
}
// 1 in the middle of a round heap, 0 in the gaps between them.
float heaps(vec3 at, int count) {
  vec3 q = at * float(count);
  ivec3 cell = ivec3(floor(q));
  float nearest = 1.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec3 other = cell + ivec3(x, y, z);
    vec3 away = vec3(other) + random3((other + count) % count, count) - q;
    nearest = min(nearest, dot(away, away));
  }
  return 1.0 - sqrt(nearest);
}
float slope(ivec3 cell, vec3 way, int count, int salt) {
  return dot(random3((cell + count) % count, count + salt) * 2.0 - 1.0, way);
}
float soft(vec3 at, int count, int salt) {
  vec3 q = at * float(count);
  ivec3 cell = ivec3(floor(q));
  vec3 f = fract(q), s = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float sum[2];
  for (int z = 0; z < 2; z++) {
    ivec3 c = cell + ivec3(0, 0, z);
    vec3 g = f - vec3(0, 0, z);
    sum[z] = mix(
      mix(slope(c, g, count, salt), slope(c + ivec3(1, 0, 0), g - vec3(1, 0, 0), count, salt), s.x),
      mix(slope(c + ivec3(0, 1, 0), g - vec3(0, 1, 0), count, salt), slope(c + ivec3(1, 1, 0), g - vec3(1, 1, 0), count, salt), s.x), s.y);
  }
  return mix(sum[0], sum[1], s.z);
}
void main() {
  vec3 at = vec3(gl_FragCoord.xy, uSlice + 0.5) / ${SHAPE_SIZE}.0;
  float big = heaps(at, 4) * 0.6 + heaps(at, 9) * 0.28 + heaps(at, 19) * 0.12;
  float small = heaps(at, 8) * 0.6 + heaps(at, 17) * 0.4;
  float one = soft(at, 4, 11) * 0.6 + soft(at, 8, 23) * 0.28 + soft(at, 17, 37) * 0.14;
  float two = soft(at, 3, 51) * 0.62 + soft(at, 7, 67) * 0.3 + soft(at, 15, 83) * 0.14;
  color = vec4(big, small, 0.5 + 0.9 * one, 0.5 + 0.9 * two);
}`;

export const CLOUDS = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler3D uShapes;
// How many painted pixels high the sky is.
uniform float uRows;
// Our eye: the middle column, the row of the horizon and how long the lens is, in units.
uniform vec3 uEye;
// How far the wind has carried the clouds, in kilometers, and their age, that lets them grow and melt.
uniform vec3 uCarried;
// The heaps: how much of the sky they fill (0 to 1), and how high they grow, in kilometers.
uniform vec2 uHeaps;
// The thin clouds high up: how much ice there is, and how many small fleecy ones. The way the high wind blows.
uniform vec2 uHigh, uHighWay;
// To the sun or the moon.
uniform vec3 uToLight;
layout(location = 0) out vec4 heaps;
layout(location = 1) out vec4 high;

const float BASE = 1.15, FAR = 60.0;
float random(ivec2 at) {
  uvec2 q = uvec2(at + 32768) * uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return float(n >> 8) / 16777216.0;
}

// How far inside a cloud a place on the ground is: under 0 is open sky, 1 is the middle of a big one.
float insideAt(vec2 at) {
  vec2 q = at - uCarried.xy;
  float n = 0.66 * textureLod(uShapes, vec3(q / 15.0, uCarried.z), 0.0).b + 0.34 * textureLod(uShapes, vec3(vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6) / 41.0, 0.37), 0.0).a;
  return (n - mix(0.69, 0.365, uHeaps.x)) / 0.17;
}
// How thick the cloud is at a place in the air. detail: 0 leaves out its small heaps, for the light inside it or a far cloud, and over 1 adds
// the smallest ones, for a cloud close to us.
float thickAt(vec3 p, float detail) {
  float up = p.y - BASE;
  if (up <= 0.0) return 0.0;
  float inside = min(1.0, insideAt(p.xz));
  if (inside <= 0.0) return 0.0;
  // A cloud is as high as it is wide: a small one stays flat, a big one towers up.
  float share = up / (uHeaps.y * (0.16 + 0.84 * inside));
  if (share >= 1.15) return 0.0;
  vec3 q = vec3(p.x - uCarried.x, p.y * 1.1 - uCarried.z * 3.0, p.z - uCarried.y);
  float round_ = textureLod(uShapes, q / 3.4, 0.0).r;
  // Its thin rim melts away, or crumbs would hang around it.
  float body = inside * smoothstep(0.0, 0.3, inside) * (1.0 - share * share);
  // Its foot is flat, and heaps grow out of its top and its sides.
  float eaten = mix(0.35, 1.0, smoothstep(0.0, 0.3, up));
  float thick = body - (0.78 - round_) * 0.95 * eaten;
  if (thick <= 0.0) return 0.0;
  if (detail > 0.0) thick -= (0.72 - textureLod(uShapes, q / 0.95, 0.0).g) * 0.3 * eaten * min(1.0, detail);
  if (detail > 1.0) thick -= (0.7 - textureLod(uShapes, q / 0.29, 0.0).g) * 0.2 * (detail - 1.0) * (0.35 + 0.65 * eaten);
  // Heaps that grow have hard edges.
  return clamp(thick * 9.0, 0.0, 1.0) * smoothstep(0.0, 0.05, up);
}
// How much of the light of the sun reaches a place in a cloud.
float lightIn(vec3 p) {
  float way = 0.05, sum = 0.0, from = 0.0;
  for (int i = 0; i < 5; i++) {
    sum += thickAt(p + uToLight * (from + way * 0.5), i > 1 ? 0.0 : 1.0) * way;
    from += way;
    way *= 1.75;
  }
  // Light bounces around inside, so deep places are not black.
  return 0.7 * exp(-sum * 7.0) + 0.3 * exp(-sum * 1.5);
}

// Which way the small heaps of a cloud look here: 1 to the light, 0 away from it.
float facing(vec3 p) {
  vec3 q = vec3(p.x - uCarried.x, p.y * 1.1 - uCarried.z * 3.0, p.z - uCarried.y);
  float big = textureLod(uShapes, q / 3.4, 0.0).r - textureLod(uShapes, (q + uToLight * 0.22) / 3.4, 0.0).r;
  float small = textureLod(uShapes, q / 0.95, 0.0).g - textureLod(uShapes, (q + uToLight * 0.09) / 0.95, 0.0).g;
  return clamp(0.66 + 3.4 * big + 1.9 * small, 0.0, 1.0);
}

vec4 heapsAt(vec3 dir) {
  if (uHeaps.x <= 0.0) return vec4(0.0);
  float at = BASE / dir.y, end = min(FAR, (BASE + uHeaps.y * 1.15) / dir.y);
  if (at >= FAR) return vec4(0.0);
  at += random(ivec2(gl_FragCoord.xy)) * max(0.03, at * 0.006);
  float open = 1.0, light = 0.0, sky = 0.0, far = 0.0;
  for (int i = 0; i < 110 && at < end && open > 0.02; i++) {
    vec3 p = dir * at;
    float fine = max(0.03, at * 0.0065);
    float outside = -insideAt(p.xz);
    if (outside > 0.0) {
      // Nothing is here: the next cloud is farther away the less of one there is.
      at += max(fine, outside * 0.5);
      continue;
    }
    float thick = thickAt(p, 1.0 + smoothstep(9.0, 3.0, at) - 0.5 * smoothstep(12.0, 30.0, at));
    if (thick > 0.0) {
      float share = open * (1.0 - exp(-thick * fine * 26.0));
      float face = facing(p);
      light += share * lightIn(p) * (0.24 + 0.76 * face);
      // Also its foot, in the shade, has light and dark folds.
      sky += share * clamp((p.y - BASE) / (0.3 + 0.55 * uHeaps.y) + 0.5 * (face - 0.6), 0.0, 1.0);
      far += share * at / FAR;
      open -= share;
    }
    at += fine;
  }
  return vec4(light, sky, far, 1.0 - open);
}

// Threads of ice, combed by the high wind, and rows of small fleecy clouds under them.
vec2 highAt(vec3 dir) {
  if (uHigh.x + uHigh.y <= 0.0) return vec2(0.0);
  float reach = smoothstep(0.012, 0.11, dir.y);
  vec2 q = dir.xz / max(0.03, dir.y) * 8.5 - uCarried.xy * 1.5;
  vec2 way = vec2(dot(q, uHighWay), dot(q, vec2(-uHighWay.y, uHighWay.x)));
  float bend = textureLod(uShapes, vec3(way / vec2(120.0, 80.0), 0.2), 0.0).b - 0.5;
  vec2 combed = way + vec2(0.0, bend * 34.0);
  float where = textureLod(uShapes, vec3(combed / vec2(150.0, 62.0), 0.61), 0.0).a;
  float threads = textureLod(uShapes, vec3(combed / vec2(96.0, 9.5), 0.13), 0.0).b * 0.55 + textureLod(uShapes, vec3(combed / vec2(44.0, 3.1), 0.83), 0.0).b * 0.45;
  float ice = smoothstep(0.62 - 0.26 * uHigh.x, 0.86 - 0.2 * uHigh.x, where) * (0.18 + 1.5 * max(0.0, threads - 0.32));
  vec2 near = dir.xz / max(0.03, dir.y) * 4.6 - uCarried.xy;
  float group = textureLod(uShapes, vec3(near / 46.0, 0.45), 0.0).a;
  float fleece = textureLod(uShapes, vec3(near / vec2(7.4, 5.2), 0.7), 0.0).r;
  float rows = smoothstep(0.66 - 0.3 * uHigh.y, 0.84 - 0.3 * uHigh.y, group) * smoothstep(0.36, 0.72, fleece);
  return clamp(vec2(ice * min(1.0, uHigh.x * 3.0), rows * min(1.0, uHigh.y * 2.0)) * reach, 0.0, 1.0);
}

void main() {
  vec2 u = vec2(gl_FragCoord.x, uRows - gl_FragCoord.y) / ${CLOUD_GRAIN};
  vec3 dir = normalize(vec3((u.x - uEye.x) / uEye.z, max(0.0015, (uEye.y - u.y) / uEye.z), 1.0));
  heaps = heapsAt(dir);
  high = vec4(highAt(dir), 0.0, 1.0);
}`;

// Lays the clouds over the sky, in the light of the hour. For the programs that have the values of shader-sky.js and the tools of shader-tools.js.
export const CLOUDS_OVER = `uniform highp sampler2DArray uClouds;
// The layers of the last 2 pictures of the clouds, and how much of the newer one shows. Without clouds the second is 0.
uniform vec3 uCloudLayers;
uniform float uHasClouds;
// The light of a city on the clouds over it at night: its middle, how wide it is, and how strong.
uniform vec3 uCityGlow;

vec4 cloudLayer(vec2 u, int layer) {
  ivec3 size = textureSize(uClouds, 0);
  ivec2 at = ivec2(floor(u * GRAIN));
  if (at.y >= size.y) return vec4(0.0);
  at = clamp(at, ivec2(0), size.xy - 1);
  at.y = size.y - 1 - at.y;
  return mix(texelFetch(uClouds, ivec3(at, int(uCloudLayers.x) + layer), 0), texelFetch(uClouds, ivec3(at, int(uCloudLayers.y) + layer), 0), uCloudLayers.z);
}
// How much of the sun or the moon stands behind a cloud, from 0 to 1.
float hiddenSun() {
  if (uHasClouds <= 0.0) return 0.0;
  float sum = 0.0;
  for (int i = 0; i < 5; i++) sum += cloudLayer(uDisc.xy + uDisc.z * vec2(0.8 * float(i % 3 - 1), 0.7 * float(i / 2 - 1)), 0).a;
  return sum / 5.0;
}
// The light of the city under a cloud.
vec3 cityOn(vec2 u) {
  return vec3(0.3, 0.18, 0.09) * uCityGlow.z * exp(-pow((u.x - uCityGlow.x) / max(1.0, uCityGlow.y), 2.0)) * smoothstep(-0.5, 1.0, u.y / float(uHorizon));
}
// How much of a cloud is around a place, from 0 to 1. A crumb stands alone.
float cloudAround(vec2 u) {
  float sum = 0.0;
  for (int i = 0; i < 6; i++) sum += min(1.0, 1.5 * cloudLayer(u + vec2(float(i % 3 - 1) * 4.0, float(i / 3) * 3.0 - 1.5), 0).a);
  return sum / 6.0;
}
vec3 cloudsOver(vec3 c, ivec2 p, vec2 u) {
  if (uHasClouds <= 0.0) return c;
  float near = uPower * (uIsSun ? 1.0 : 0.6) * exp(-length(u - uDisc.xy) / 62.0);
  vec4 high = cloudLayer(u, 1);
  if (high.r + high.g > 0.0) {
    // Ice high up is thin and white. When the sun is low, it still stands in its light.
    vec3 thin = mix(mix(uCloudLight, uBands[7], 0.2), uCloudWarm, 0.8 * uLowSun * (1.0 - uNight));
    thin = mix(thin, uGlow, near * 0.7);
    float ice = floor(high.r * 10.0 + 0.4 + 0.7 * (dither(p) - 0.5)) / 10.0;
    float fleece = floor(high.g * 7.0 + 0.4 + 0.7 * (dither(p) - 0.5)) / 7.0;
    c = mix(c, thin, clamp(ice * 0.72, 0.0, 0.8));
    c = mix(c, mix(mix(uCloudMiddle, uBands[5], 0.3), thin, 0.35 + 0.65 * fleece), fleece * 0.8);
  }
  vec4 heap = cloudLayer(u, 0);
  if (heap.a < 0.03) return c;
  vec3 own = heap.rgb / heap.a;
  // The painted tones: dark at the flat foot, light where the sun gets to.
  float tone = clamp(0.02 + 0.3 * own.g + 0.94 * own.r, 0.0, 1.0);
  tone = floor(tone * 13.0 + 0.5 + 0.7 * (dither(p) - 0.5)) / 13.0;
  vec3 foot = mix(uCloudDark, uBands[3], 0.2) * mix(vec3(0.7, 0.72, 0.76), vec3(0.78, 0.72, 0.86), uLowSun);
  vec3 body = tone < 0.5 ? mix(foot, uCloudMiddle, tone * 2.0) : mix(uCloudMiddle, uCloudLight, tone * 2.0 - 1.0);
  // A low sun reaches only one side, with gold and red.
  vec3 evening = mix(foot * 0.92, uCloudWarm, smoothstep(0.12, 0.72, own.r));
  body = mix(body, evening, 0.85 * uLowSun * (1.0 - uNight));
  body = mix(body, body * 0.72, uNight);
  // The moon draws a silver line around them.
  if (!uIsSun) body += vec3(0.44, 0.52, 0.72) * uPower * uNight * smoothstep(0.15, 0.8, own.r);
  // Before a covered sky they are heavy and grey.
  body = mix(body, mix(uDeckDark, uDeckLight, tone), 0.75 * uDeck.x);
  body += cityOn(u) * (1.0 - 0.7 * own.g);
  // Thin edges near the sun glow.
  body = mix(body, uGlow, near * (0.25 + 0.6 * (1.0 - heap.a)));
  // Far away the air takes their color.
  body = mix(body, mix(uBands[7], uBands[6], 0.4), 0.82 * (1.0 - exp(-own.b * 2.3)));
  // Far away, the last bits of a cloud are only crumbs: they go.
  float whole = mix(1.0, smoothstep(0.22, 0.42, cloudAround(u)), smoothstep(0.08, 0.2, own.b));
  float edge = floor(smoothstep(0.12, 0.8, heap.a) * whole * 9.0 + 0.5 + 0.7 * (dither(p) - 0.5)) / 9.0;
  return mix(c, body, clamp(edge, 0.0, 1.0) * (1.0 - smoothstep(0.62, 1.0, own.b)));
}
`;
