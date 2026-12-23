// The program that paints a view of many pieces, like the lake. It turns the numbers of a frame into colors, and adds what moves
// everywhere at once: sky, wind in the leaves, water, mist, lamp light, rain and snow.
// Every place in it is a whole pixel of the grid, counted from the top left. u is the same place in units.

import { CYCLE, FAMILY, KIND, LAYER, LAYER_SIZE } from "./numbers.js";
import { CITY, FALLING_WEATHER, FOG_RISE, SKY_PARTS, SKY_VALUES } from "../engine/shader-sky.js";
import { TOOLS } from "../engine/shader-tools.js";
import { WIND_POINTS } from "../engine/wind.js";

export const LAMPS = 4;
export const PATHS = 4;
export const RINGS = 10;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
out vec4 color;

uniform usampler2D uNear, uFar, uWater, uBoat, uBoatRoom;
uniform sampler2D uTable;
uniform ivec2 uSize;
uniform int uUnit, uMargin, uHorizon, uWaterTop, uWaterBottom, uWaterSpare, uWaterWidth;
uniform vec2 uWaterShift;
uniform float uTime, uWind[${WIND_POINTS}];
uniform bool uFine;

const int LEAF = ${KIND.leaf}, GRASS = ${KIND.grass}, PLANT = ${KIND.plant}, FRONT = ${KIND.front};
const int MOUNTAIN = ${KIND.mountain}, WATER = ${KIND.water}, ICE = ${KIND.ice}, SMOKE = ${KIND.smoke}, LIGHT = ${KIND.light};

// The color of a number, and its kind in the alpha.
vec4 look(uint number) {
  return texelFetch(uTable, ivec2(int(number & 255u), int(number >> 8)), 0);
}
int kindOf(vec4 c) { return int(c.a * 255.0 + 0.5); }
uint family(uint number, uint wanted) { return (number & 4095u) | (wanted << 12); }

${TOOLS}uint nearAt(ivec2 p) { return texelFetch(uNear, ivec2(clamp(p.x + uMargin, 0, uSize.x + 2 * uMargin - 1), clamp(p.y, 0, uSize.y - 1)), 0).r; }
uint farAt(ivec2 p) {
  if (p.y < 0 || p.y >= uWaterTop) return 0u;
  return texelFetch(uFar, ivec2(clamp(p.x + uMargin, 0, uSize.x + 2 * uMargin - 1), p.y), 0).r;
}
`;

const SKY = `
${SKY_VALUES}
${SKY_PARTS}vec3 skyAt(ivec2 p, vec2 u) {
  return boltAt(openSkyAt(p, u, u), u);
}
`;

const LAND = `
const float uCityPixels = 2.0;
${CITY}// The city at a pixel. Its alpha is 0 where there is none, or where the forest hides it.
vec4 cityBehind(ivec2 p, uint far) {
  if (!uHasCity || p.y < 0 || (far > 0u && kindOf(look(far)) != MOUNTAIN)) return vec4(0.0);
  return cityAt((vec2(p) + 0.5) / float(uUnit));
}
uniform vec3 uMist;
uniform float uMistAmount, uFog, uRain, uSnow, uHail, uFlash;
${FOG_RISE}// The middle rows of the 2 banks of mist, in units.
uniform vec2 uMistRows;
uniform vec4 uHalo[${LAMPS}], uPool[${LAMPS}];
// power of the light in the air and on the ground, and 1 when the lamp stands on the far shore.
uniform vec3 uLampPower[${LAMPS}];
uniform float uLamp;
// The light on the water. path: x, first row, half width there, half width at the near shore. look: how full it is, 1
// for the sun or the moon and 0 for a lamp.
uniform vec4 uPath[${PATHS}];
uniform vec2 uPathLook[${PATHS}];
uniform vec3 uPathColor, uUnder;
// Rings on the water: x, y, age in seconds, strength.
uniform vec4 uRing[${RINGS}];

const vec3 LAMP = vec3(1.0, 0.784, 0.44);

float mistAt(vec2 u, ivec2 p) {
  float upper = max(0.0, 1.0 - abs(u.y - uMistRows.x) / 15.0) * 0.8;
  float lower = max(0.0, 1.0 - abs(u.y - uMistRows.y) / 19.0);
  float strength = (upper + lower) * uMistAmount * 3.4;
  if (strength <= 0.0) return 0.0;
  float lean = (u.y - uMistRows.x) * (upper > 0.0 ? 1.8 : -1.8);
  float bank = clamp(noise(vec2((downwind(u.x) + lean - uTime * 2.2) / 74.0, upper > 0.0 ? 3.0 : 9.0)) * 2.1 - 0.62, 0.0, 1.0);
  float hole = noise(vec2((downwind(u.x) - uTime * 3.1) / 21.0, u.y / 14.0 + 8.0));
  float amount = strength * (0.12 + bank * (0.55 + 0.6 * hole));
  return min(0.62, 0.2 * (uFine ? amount : floor(amount + dither(p) * 0.9)));
}

uint waterNumber(ivec2 p, int flow) {
  int down = clamp(p.y - uWaterTop, 0, uWaterBottom - uWaterTop - 1);
  float share = float(down) / float(uWaterBottom - uWaterTop);
  int shift = int(round(mix(uWaterShift.x, uWaterShift.y, share)));
  int column = p.x - shift + uWaterSpare - flow;
  column = ((column % uWaterWidth) + uWaterWidth) % uWaterWidth;
  return texelFetch(uWater, ivec2(column, down), 0).r;
}

// How far the small waves push what we see in them, in units. They come from 2 sides over the whole lake, so the picture bends
// softly in every direction, and no row slides past another one.
vec2 swellAt(vec2 u, float down, float near, float gust) {
  float size = 0.16 + 0.84 * near;
  vec2 at = vec2(u.x * 0.055, down * 0.62) / size;
  float one = sin(at.x + at.y * 1.1 - uTime * 1.25 + 11.0 * noise(at * 0.47 + uTime * 0.07));
  float two = sin(at.y * 1.7 - at.x * 1.6 - uTime * 0.9 + 12.0 * noise(at * 0.62 + 40.0 - uTime * 0.05));
  float three = noise(vec2(u.x / 7.0, down / (0.8 + 3.4 * near) - uTime * 0.8)) * 2.0 - 1.0;
  float power = 0.55 + 0.9 * gust;
  return vec2((0.6 * one + 0.45 * two + 0.8 * three) * (0.35 + 2.1 * near), (0.5 * two + 0.5 * three) * (0.1 + 0.9 * near)) * power;
}

// The light of the sun, the moon and the lamps on the water: short flat dashes in patches, with dark gaps. It gets wider
// toward us. Each dash flares up at its place and goes out again, where a small wave turns to the light.
vec3 pathsAt(vec3 c, ivec2 p, vec2 u, float down, bool isIce) {
  for (int i = 0; i < ${PATHS}; i++) {
    vec4 path = uPath[i];
    if (path.z <= 0.0 || down < path.y) continue;
    float near = (down - path.y) / (float(uWaterBottom - uWaterTop) / float(uUnit) - path.y);
    float thick = 1.4 + near * 2.6;
    int wave = int(floor(down / thick));
    float drift = (noise(vec2(down / (2.0 + 9.0 * near), uTime * 0.45 + 7.0 * float(i))) - 0.5) * (1.5 + 9.0 * near);
    float patch_ = noise(vec2(down / (1.6 + 4.0 * near) - uTime * 0.3, float(i) * 3.0));
    float half_ = mix(path.z, path.w, near) * (0.35 + 0.9 * patch_);
    float away = u.x - path.x - drift;
    if (abs(away) > half_) continue;
    int dashRow = uFine ? int(floor(down * mix(2.0, 0.8, near))) : int(floor(down / (near > 0.45 ? 2.0 : 1.0)));
    ivec2 cell = ivec2(int(floor((u.x + float((wave * 7) % 13)) / (2.0 + near * 5.0))), dashRow);
    float age = uTime * (0.35 + 0.5 * random(cell + 41)) + random(cell + 17) * 9.0;
    float dash = random(cell + int(floor(age)) * 13);
    float flare = smoothstep(0.0, 0.3, fract(age)) * smoothstep(1.0, 0.55, fract(age));
    float strength = 1.0 - abs(away) / (half_ + 1.0);
    if (isIce) {
      if (uPathLook[i].y > 0.5) c = mix(c, uPathColor, 0.32 * strength * uPower);
      continue;
    }
    if (dash > uPathLook[i].x * (0.35 + strength * 0.75) * flare) continue;
    float level = min(2.0, floor(strength * 1.9 + dash * 1.2));
    float glint = 0.5 + 0.5 * cos((dash * 97.0 - uTime / 5.5) * 6.2832);
    float bright = 0.26 + 0.24 * level + 0.28 * glint * glint;
    c = uPathLook[i].y > 0.5 ? mix(uUnder, uPathColor, bright) : mix(c, LAMP, bright * uLamp);
  }
  return c;
}

// Rings from a duck, a fish or a drop of rain: flat ellipses that grow and get weak.
float ringsAt(vec2 u, float near) {
  float light = 0.0;
  for (int i = 0; i < ${RINGS}; i++) {
    vec4 ring = uRing[i];
    if (ring.w <= 0.0) continue;
    float away = length((u - ring.xy) * vec2(1.0, 3.2));
    for (int k = 0; k < 2; k++) {
      float radius = ring.z * 7.0 - float(k) * 5.0;
      if (radius > 0.0) light += ring.w * exp(-abs(away - radius) * 1.3) * exp(-ring.z * 0.9);
    }
  }
  if (uRain > 0.0) {
    vec2 size = mix(vec2(9.0, 3.0), vec2(26.0, 9.0), near);
    ivec2 cell = ivec2(floor(u / size));
    float cycle = uTime * 1.1 + random(cell) * 7.0;
    int turn = int(floor(cycle));
    float age = fract(cycle);
    if (random(cell + turn * 17) < uRain * 0.55) {
      vec2 middle = (vec2(cell) + 0.3 + 0.4 * vec2(random(cell + turn), random(cell - turn))) * size;
      float away = length((u - middle) * vec2(1.0, 3.0));
      light += exp(-abs(away - age * size.x * 0.4) * 1.6) * (1.0 - age) * 0.7;
    }
  }
  return light;
}

// What stands behind the water, in the mirror. On the fine grid it is mixed from the 4 pixels around the place: whole
// pixels would jump to the side row by row.
vec3 mirrorPixel(ivec2 q, vec3 water, uint mirror) {
  uint far = farAt(q);
  vec3 c = far > 0u ? look(family(far, mirror)).rgb : water;
  vec4 city = cityBehind(q, far);
  return mix(c, city.rgb, city.a * (0.62 - 0.16 * float(mirror)));
}
vec3 mirrorAt(vec2 q, vec3 water, uint mirror) {
  if (!uFine) return mirrorPixel(ivec2(round(q)), water, mirror);
  ivec2 corner = ivec2(floor(q));
  vec2 share = fract(q);
  vec3 upper = mix(mirrorPixel(corner, water, mirror), mirrorPixel(corner + ivec2(1, 0), water, mirror), share.x);
  vec3 lower = mix(mirrorPixel(corner + ivec2(0, 1), water, mirror), mirrorPixel(corner + ivec2(1, 1), water, mirror), share.x);
  return mix(upper, lower, share.y);
}

vec3 waterAt(ivec2 p, vec2 u) {
  float down = u.y - float(uWaterTop) / float(uUnit);
  float near = down / (float(uWaterBottom - uWaterTop) / float(uUnit));
  uint here = waterNumber(p, 0);
  vec4 own = look(here & 4095u);
  bool isIce = kindOf(own) == ICE;
  vec3 c = own.rgb;
  float gust = windAt(u.x);
  if (!isIce) {
    // The painted ripples bend with the waves. In patches that come and go, others take their place.
    vec2 push = swellAt(u, down, near, gust);
    float turn = noise(vec2(u.x / (9.0 + 26.0 * near) - uTime * 0.11, down / (1.4 + 6.0 * near) + uTime * 0.23));
    float other = noise(vec2(u.x / (12.0 + 20.0 * near) + uTime * 0.13, down / (1.7 + 5.0 * near) - uTime * 0.19 + 60.0));
    int place_ = (turn > 0.5 ? 0 : 211) + (other > 0.5 ? 0 : 97);
    uint number = waterNumber(p + ivec2(round(push * float(uUnit))), place_ * uUnit);
    own = look(number & 4095u);
    if (kindOf(own) == ICE) {
      number = ${LAYER.water * LAYER_SIZE + 2 * 6 * CYCLE + 2 * CYCLE}u | ${FAMILY.reflection + 1}u << 12;
      own = look(number & 4095u);
    }
    c = own.rgb;
    uint mirror = number >> 12;
    if (mirror > 0u) {
      float deep = min(1.0, down * 0.05);
      float wobble = push.x * (0.35 + 0.75 * deep) * deep;
      float lift = push.y * 2.6 * deep;
      vec2 q = vec2(float(p.x) + wobble * float(uUnit), float(2 * uWaterTop - 1 - p.y) + lift * float(uUnit));
      c = mirrorAt(q, c, mirror);
    }
    // A gust is a dark, rough patch that runs over the lake.
    float rough = gust * smoothstep(0.35, 0.75, noise(vec2((downwind(u.x) - uTime * 40.0) / 70.0, down / 16.0)));
    c *= 1.0 - 0.16 * soften(rough, 5.0, p);
    float ring = ringsAt(u, near);
    c = mix(c, uPathColor * 0.6 + c * 0.6, min(0.75, soften(ring, 4.0, p)));
  }
  return pathsAt(c, p, u, down, isIce);
}

// The boat, see life/boat.js. uBoat: its numbers, and in a row under them how far down it goes in each column.
// uBoatRoom: the pixels that it may cover, in the box uBoatBox (left, top, width, height). uBoatPlace: where its middle is
// now, and the sine and cosine of its turn. uBoatMiddle: the middle in its own picture. All in pixels.
uniform bool uHasBoat, uIsAfloat;
uniform vec4 uBoatBox, uBoatPlace;
uniform vec2 uBoatMiddle;
// The rope: both ends, how far it hangs, and the numbers of its 2 colors.
uniform vec4 uRope;
uniform vec3 uRopeLook;

// The weights of 4 pixels in a row for a place between the middle 2: sharp, so a boat that glides stays crisp.
vec4 sharpWeights(float t) {
  return 0.5 * vec4(-t + 2.0 * t * t - t * t * t, 2.0 - 5.0 * t * t + 3.0 * t * t * t, t + 4.0 * t * t - 3.0 * t * t * t, -t * t + t * t * t);
}
uint boatNumber(ivec2 at) {
  ivec2 size = textureSize(uBoat, 0) - ivec2(0, 1);
  if (at.x < 0 || at.y < 0 || at.x >= size.x || at.y >= size.y) return 0u;
  return texelFetch(uBoat, at, 0).r;
}
// The color of the boat at a place of its own picture, and how much of it is there. lamp: the lamp light on it.
vec4 boatAt(vec2 at, float lamp) {
  ivec2 corner = ivec2(floor(at - 0.5));
  vec2 share = fract(at - 0.5);
  vec4 across = sharpWeights(share.x), down = sharpWeights(share.y);
  vec4 sum = vec4(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    uint number = boatNumber(corner + ivec2(x - 1, y - 1));
    if (number == 0u) continue;
    vec3 c = mix(look(number).rgb, look(family(number, ${FAMILY.glow}u)).rgb, lamp);
    sum += vec4(c, 1.0) * across[x] * down[y];
  }
  if (sum.a < 0.02) return vec4(0.0);
  return vec4(sum.rgb / sum.a, smoothstep(0.25, 0.75, sum.a));
}
// The row where the hull meets the water, or 0 beside it.
float hullFoot(float x) {
  ivec2 size = textureSize(uBoat, 0);
  float at = clamp(x - 0.5, 0.0, float(size.x - 2));
  float a = float(texelFetch(uBoat, ivec2(int(at), size.y - 1), 0).r), b = float(texelFetch(uBoat, ivec2(int(at) + 1, size.y - 1), 0).r);
  return a > 0.0 && b > 0.0 ? mix(a, b, fract(at)) : 0.0;
}
vec3 boatOver(vec3 c, ivec2 p, vec2 u, bool isWater, float lamp) {
  ivec2 inBox = p - ivec2(uBoatBox.xy);
  if (inBox.x < 0 || inBox.y < 0 || inBox.x >= int(uBoatBox.z) || inBox.y >= int(uBoatBox.w)) return c;
  if (texelFetch(uBoatRoom, inBox, 0).r == 0u) return c;
  vec2 pixel = vec2(p) + 0.5;
  vec2 away = pixel - uBoatPlace.xy;
  vec2 at = vec2(away.x * uBoatPlace.w + away.y * uBoatPlace.z, away.y * uBoatPlace.w - away.x * uBoatPlace.z) + uBoatMiddle;
  float unit = float(uUnit);
  if (isWater && uIsAfloat) {
    // Its mirror image is soft and broken, and gets weak on its way down. Right under the hull the water is dark.
    float down = (at.y - hullFoot(at.x)) / unit;
    float wave = (sin(u.y * 1.25 - uTime * 1.9) * 0.8 + sin(u.y * 0.57 + uTime * 1.2) * 0.6) * unit * clamp(down / 4.0, 0.0, 1.0);
    float foot = hullFoot(at.x + wave);
    down = (at.y - foot) / unit;
    // The side of the stern stands upright: it has no image of its own.
    bool isHull = foot > 0.0 && hullFoot(at.x + wave + 3.0 * unit) > 0.0;
    if (isHull && down > -2.0 && down < 15.0) {
      vec4 image = boatAt(vec2(at.x + wave, 2.0 * foot - at.y), 0.0);
      c = mix(c, image.rgb * vec3(0.5, 0.58, 0.72) + c * 0.2, image.a * 0.72 * (1.0 - max(0.0, down) / 15.0));
      c *= 1.0 - 0.34 * exp(-max(0.0, down) / 1.1);
    }
  }
  vec4 boat = boatAt(at, lamp);
  c = mix(c, boat.rgb, boat.a);
  // The rope hangs in a bow from the post to the bow of the boat. Its 2 strands wind around each other.
  float nearest = 99.0, along = 0.0;
  vec2 from = uRope.xy;
  for (int i = 1; i <= 14; i++) {
    float t = float(i) / 14.0;
    vec2 to = mix(uRope.xy, uRope.zw, t) + vec2(0.0, 4.0 * uRopeLook.x * t * (1.0 - t));
    vec2 way = to - from;
    float share = clamp(dot(pixel - from, way) / dot(way, way), 0.0, 1.0);
    float side = length(pixel - from - way * share);
    if (side < nearest) { nearest = side; along = t + (share - 1.0) / 14.0; }
    from = to;
  }
  float rope = 1.0 - smoothstep(0.35 * unit, 0.35 * unit + 0.8, nearest);
  if (rope > 0.0) {
    uint number = uint(fract(along * 9.0) < 0.6 ? uRopeLook.y : uRopeLook.z);
    c = mix(c, mix(look(number).rgb, look(family(number, ${FAMILY.glow}u)).rgb, lamp), rope);
  }
  return c;
}

// Two swings, of which each place has its own mix. Both have one speed all over the picture, or neighbors would drift apart
// with the hours.
float swing(float slow, float fast, vec2 at) {
  float share = noise(at * 0.6 + 7.0);
  return mix(sin(uTime * slow + 9.0 * noise(at)), sin(uTime * fast + 9.0 * noise(at + 31.0)), share);
}

// What bends in the wind: a pixel shows the leaf that the wind blew here from the left. Under it, the still one stays.
uint swayed(uint number, ivec2 p, vec2 u) {
  int kind = number == 0u ? 0 : kindOf(look(number));
  float wind = windAt(u.x);
  float unit = float(uUnit);
  float foot = u.y > 300.0 ? 366.0 : 280.0;
  float height = clamp((foot - u.y) / (u.y > 300.0 ? 46.0 : 22.0), 0.0, 1.2);
  if (height > 0.0) {
    float bend = uWindSide * 3.6 * height * height * wind * (0.7 + 0.3 * sin(uTime * 2.2 + u.x * 0.05)) + 0.7 * height * sin(uTime * 1.1 + u.x * 0.06);
    int move = int(round(bend * unit));
    if (move != 0) {
      uint other = nearAt(p - ivec2(move, 0));
      if (other > 0u && kindOf(look(other)) == PLANT) return other;
    }
  }
  if (kind == PLANT || kind == FRONT || kind == LIGHT) return number;
  if (kind != GRASS) {
    // Heavy boughs swing slowly and lean away from a gust, twigs follow faster, and leaves tremble on them.
    float gust = windAt(u.x - 24.0 + 48.0 * noise(vec2(u.x / 70.0, u.y / 30.0 + uTime * 0.08)));
    float bough = swing(1.5, 2.1, u / 44.0);
    float twig = swing(3.1, 4.3, u / 13.0 + 20.0);
    float leaf = swing(7.7, 10.6, u / 5.0 + 50.0);
    vec2 push = vec2(uWindSide * 2.2 * gust * (0.62 + 0.38 * bough) + 0.5 * bough * (0.25 + gust) + 0.62 * twig * (0.2 + gust) + 0.4 * leaf * (0.1 + gust), 0.35 * gust * bough + 0.4 * leaf * (0.1 + gust));
    ivec2 move = ivec2(round(push * unit));
    if (move == ivec2(0)) return number;
    uint other = nearAt(p - move);
    int there = other == 0u ? 0 : kindOf(look(other));
    if (there == LEAF) return other;
    // Behind a leaf that moved away we see what is behind it.
    return kind == LEAF && (there == 0 || there == WATER) ? other : number;
  }
  // A gust combs the lawn: the blades lean in waves that run over it, and tremble.
  float wave = noise(vec2(downwind(u.x) / 34.0 - uTime * 1.5, u.y / 9.0));
  float blade = uWindSide * (0.25 + wind) * (2.4 * wave * wave + 0.7 * sin(uTime * 3.1 + 14.0 * noise(vec2(u.x / 5.0, u.y / 3.0))));
  int lean = int(round(blade * unit * 0.62 * clamp((u.y - 262.0) / 60.0, 0.3, 1.0)));
  if (lean == 0) return number;
  uint other = nearAt(p - ivec2(lean, 0));
  return other > 0u && kindOf(look(other)) == GRASS ? other : number;
}

// How much lamp light falls here, from 0 to 1.
float lampAt(vec2 u, bool isFar) {
  float light = 0.0;
  for (int i = 0; i < ${LAMPS}; i++) {
    if ((uLampPower[i].z > 0.5) != isFar) continue;
    float halo = max(0.0, 1.0 - length((u - uHalo[i].xy) / uHalo[i].zw));
    float pool = max(0.0, 1.0 - length((u - uPool[i].xy) / uPool[i].zw));
    light += pow(halo, 1.35) * uLampPower[i].x + pow(pool, 1.35) * uLampPower[i].y;
  }
  return min(1.0, light * 0.25);
}

// Beams of a low sun: how much open sky lies on the way from here to the sun.
float beamsAt(ivec2 p, vec2 u) {
  vec2 way = (uDisc.xy - u) / 15.0;
  float far = length(uDisc.xy - u);
  if (far > 330.0) return 0.0;
  float fade = 1.0 - smoothstep(200.0, 330.0, far);
  float open = 0.0;
  float start = random(p) * 0.9;
  for (int i = 0; i < 14; i++) {
    vec2 at = u + way * (float(i) + start);
    ivec2 q = ivec2(at * float(uUnit));
    if (q.y >= uWaterTop || q.x < 0 || q.x >= uSize.x) continue;
    if (nearAt(q) == 0u && farAt(q) == 0u) open += 0.25 + 0.75 * float(i) / 13.0;
  }
  return open / 8.75 * exp(-far / 130.0) * fade;
}

${FALLING_WEATHER}float fogAt(vec2 u, bool isFar, bool isWater, bool isFront) {
  float bank = 0.8 + 0.4 * (noise(vec2((downwind(u.x) - uTime * 3.0) / 90.0, u.y / 30.0)) - 0.5);
  if (isFar) return 0.84 * bank;
  if (isFront) return 0.1;
  if (isWater) return mix(0.8, 0.42, clamp((u.y - 184.0) / 100.0, 0.0, 1.0)) * bank;
  return mix(0.4, 0.14, clamp((u.y - 270.0) / 80.0, 0.0, 1.0)) * bank;
}

void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), uSize.y - 1 - int(gl_FragCoord.y));
  vec2 u = (vec2(p) + 0.5) / float(uUnit);
  float fog = uFog > 0.0 ? risenFog(u) : 0.0;
  uint number = swayed(nearAt(p), p, u);
  vec4 own = number == 0u ? vec4(0.0) : look(number);
  int kind = number == 0u ? 0 : kindOf(own);
  bool isWater = kind == WATER;
  bool isBehind = kind == 0 || kind == SMOKE;
  bool isFar = false;
  vec3 c = own.rgb;
  if (isBehind) {
    uint far = farAt(p);
    if (far == 0u) {
      c = skyAt(p, u);
      c = mix(c, uMist, fog * 0.6 * smoothstep(30.0, 150.0, u.y));
    } else {
      isFar = true;
      vec4 land = look(far);
      c = land.rgb;
      // A gust that crosses the far shore turns the light side of the leaves up.
      if (kindOf(land) != MOUNTAIN && kindOf(land) != LIGHT) c *= 1.0 + 0.2 * windAt(u.x) * (noise(vec2(downwind(u.x) / 26.0 - uTime * 0.9, u.y / 8.0)) * 0.6 + noise(vec2(downwind(u.x) / 5.0 - uTime * 1.9, u.y / 3.0)) * 0.4 - 0.45);
      float light = lampAt(u, true) * uLamp;
      if (light > 0.0 && kindOf(land) != LIGHT) c = mix(c, look(family(far, ${FAMILY.glow}u)).rgb, soften(light, 4.0, p));
      // The shine of a low sun flows over the ridge.
      c = mix(c, uGlow, soften(0.5 * uBeams * uLowSun * exp(-length(u - uDisc.xy) / 34.0), 6.0, p));
      c = mix(c, uMist, mistAt(u, p));
      if (fog > 0.0) c = mix(c, uMist, fog * fogAt(u, true, false, false));
    }
    vec4 city = cityBehind(p, far);
    if (city.a > 0.0) {
      c = mix(city.rgb, uMist, mistAt(u, p));
      if (fog > 0.0) c = mix(c, uMist, fog * fogAt(u, true, false, false));
    }
    if (kind == SMOKE) c = mix(c, own.rgb, 0.09 * (1.0 + float(number & 7u)));
  } else if (isWater) {
    c = waterAt(p, u);
    c = mix(c, uMist, mistAt(u, p));
  } else {
    float light = lampAt(u, false) * uLamp;
    if (light > 0.0 && kind != LIGHT) c = mix(c, look(family(number, ${FAMILY.glow}u)).rgb, soften(light, 4.0, p));
    // Where the wind lays the grass down, its light side shows.
    if (kind == GRASS) c *= 1.0 + 0.24 * windAt(u.x) * (soften(smoothstep(0.35, 0.8, noise(vec2(downwind(u.x) / 42.0 - uTime * 1.3, u.y / 11.0)) * 0.7 + 0.3 * noise(vec2(downwind(u.x) / 13.0 - uTime * 2.6, u.y / 5.0))), 7.0, p) - 0.3);
  }
  if (uHasBoat) c = boatOver(c, p, u, isWater && kindOf(look(waterNumber(p, 0) & 4095u)) != ICE, soften(lampAt(u, false) * uLamp, 4.0, p));
  if (fog > 0.0 && !isBehind && kind != LIGHT) c = mix(c, uMist, fog * fogAt(u, false, isWater, kind == PLANT));
  if (uBeams * uLowSun > 0.02) c += uGlow * soften(beamsAt(p, u) * uBeams * uLowSun * 0.42, 8.0, p);
  if (uRain > 0.0) c = rainAt(c, u);
  if (uSnow > 0.0) c = snowAt(c, u);
  if (uHail > 0.0) c = hailAt(c, u);
  c = mix(c, vec3(1.0), uFlash);
  // Less than one step of brightness, so soft skies show no edges.
  color = vec4(c + (uFine ? (random(p) - 0.5) / 255.0 : 0.0), 1.0);
}
`;

export const PAINT = HEAD + SKY + LAND;
