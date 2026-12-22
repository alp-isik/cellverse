// The sky view in one program: the sky of all painted views (engine/shaders.js) with its real stars, then clouds, then a low
// dark line of land with the lights of a town, and the weather in front of it.
// Places are in units (640 x 360), from the top left.

import { FALLING_WEATHER, FOG_RISE, SKY_PARTS, SKY_VALUES, TOOLS } from "../engine/shaders.js";
import { SPACE } from "../engine/space.js";
import { WIND_POINTS } from "../engine/wind.js";

export const HORIZON = 304;
// How wide our eyes are open: so many units for one radian at the horizon. Then the top of the picture is 80 degrees up.
const LENS = "181.0";

export const SKY_VIEW = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
out vec4 color;
uniform ivec2 uSize;
uniform int uUnit, uMargin, uHorizon;
uniform bool uFine;
uniform float uTime, uWind[${WIND_POINTS}];
uniform usampler2D uClouds;
uniform sampler2D uCloudColors, uStars;
uniform vec3 uMist, uPathColor;
uniform float uMistAmount, uFog, uRain, uSnow, uHail, uFlash;
// Where we stand and look: sine and cosine of the latitude, 1 to the south and -1 to the north, and how far the stars have
// turned (radians).
uniform vec4 uStand;
// The land: how high its hills are, how many trees it has, how much snow lies on it, and 1 with water before it.
uniform vec4 uLand;
// The town: the middle of it, how wide it is, how big (0 to 1), and how much of its light is on.
uniform vec4 uTown;
// A number for this place, so no 2 horizons are the same.
uniform float uSeed;
${TOOLS}
${SKY_VALUES}
${FOG_RISE}
${SPACE}
${SKY_PARTS}
${FALLING_WEATHER}
const float LEVEL = ${HORIZON}.0;
const float DEGREE = 0.01745329;

// ---- The stars

// The direction to the stars behind a place of the picture, for where we stand and the hour.
vec3 toStars(vec2 u) {
  // A lens that keeps every shape (stereographic), so the figures of the stars are right and each star is round.
  vec2 at = vec2(u.x - 320.0, LEVEL - u.y) / (2.0 * ${LENS});
  float r = dot(at, at);
  float south = (1.0 - r) / (1.0 + r) * uStand.z, west = 2.0 * at.x / (1.0 + r) * uStand.z, up = 2.0 * at.y / (1.0 + r);
  float over = up * uStand.x - south * uStand.y;
  float around = uStand.w - atan(west, up * uStand.y + south * uStand.x);
  float flat_ = sqrt(max(0.0, 1.0 - over * over));
  return vec3(cos(around) * flat_, sin(around) * flat_, over);
}

// The bright stars from their map: the ones in the degree of this pixel and in the ones around it.
vec3 brightStarsAt(vec3 way, float size, float calm) {
  float around = atan(way.y, way.x) / DEGREE;
  float over = asin(clamp(way.z, -1.0, 1.0)) / DEGREE;
  ivec2 here = ivec2(int(floor(around + 360.0)) % 360, int(floor(over + 90.0)));
  vec3 light = vec3(0.0);
  int reach = abs(over) > 60.0 ? 3 : 1;
  for (int y = -1; y <= 1; y++) for (int x = -reach; x <= reach; x++) {
    ivec2 cell = ivec2((here.x + x + 360) % 360, here.y + y);
    if (cell.y < 0 || cell.y > 179) continue;
    vec4 star = texelFetch(uStars, cell, 0);
    if (star.b <= 0.0) continue;
    float a = (float(cell.x) + star.r) * DEGREE, o = (float(cell.y) + star.g - 90.0) * DEGREE;
    float away = length(cross(way, vec3(cos(a) * cos(o), sin(a) * cos(o), sin(o)))) * size;
    // Stars low in the sky flicker, because more air lies before them.
    float flicker = 1.0 - (1.0 - calm) * 0.6 * noise(vec2(uTime * 7.0 + a * 90.0, o * 40.0));
    float power = star.b * star.b * 3.4 * flicker;
    vec3 tint = mix(vec3(0.76, 0.87, 1.0), vec3(1.0, 0.74, 0.48), star.a);
    float radius = 0.65 + 1.45 * star.b;
    light += tint * power * (1.0 - smoothstep(radius * 0.5, radius + 0.35, away));
    light += tint * power * 0.16 * exp(-away / (0.8 + 2.2 * star.b));
  }
  return light;
}

// Curtains of northern light at 3 distances. Each hangs down to a bright edge, and its rays wander.
vec3 curtainsAt(vec2 u) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float n = float(i);
    float size = 1.0 - 0.24 * n;
    float x = u.x / size + n * 340.0 + uTime * (0.9 - 0.3 * n);
    float edge = 214.0 + 14.0 * n - 74.0 * size * (noise(vec2(x / 210.0, uTime * 0.013 + n * 9.0)) - 0.2) - 16.0 * noise(vec2(x / 47.0, uTime * 0.05 + n));
    float fold = noise(vec2(x / 74.0 - uTime * 0.02, n * 5.0 + uTime * 0.03));
    float ray = 0.45 * noise(vec2(x / 4.0 + 2.0 * sin(uTime * 0.1), uTime * 0.4 + n * 31.0)) + 0.55 * noise(vec2(x / 13.0, uTime * 0.21 + n * 7.0));
    float up = (edge - u.y) / ((58.0 + 120.0 * ray) * size);
    float body = up < 0.0 ? exp(up * 18.0) : exp(-up * 2.1) * (1.0 - smoothstep(0.6, 1.5, up));
    vec3 tint = mix(vec3(0.2, 0.95, 0.52), mix(vec3(0.35, 0.45, 0.95), vec3(0.78, 0.3, 0.72), smoothstep(0.7, 1.2, up)), smoothstep(0.2, 0.9, up));
    light += (tint * body * (0.25 + 0.75 * ray) + vec3(0.6, 1.0, 0.76) * exp(-abs(up) * 30.0) * 0.3) * smoothstep(0.24, 0.7, fold) * (0.95 - 0.22 * n);
  }
  // A soft veil lies over the whole sky.
  return light + vec3(0.1, 0.42, 0.3) * 0.22 * noise(vec2(u.x / 190.0 + uTime * 0.01, u.y / 90.0)) * smoothstep(LEVEL, 160.0, u.y);
}

// ---- The sky, without the land

vec3 heavenAt(ivec2 p, vec2 u) {
  vec3 c = skyBand(u, p);
  float shine = shineAt(u);
  float high = clamp((LEVEL - u.y) / LEVEL, 0.0, 1.0);
  // A big town lights the air over it, and hides the small stars.
  float dome = uTown.w * uTown.z * exp(-pow((u.x - uTown.x) / (150.0 + 190.0 * uTown.z), 2.0)) * exp(-max(0.0, LEVEL - u.y) / (34.0 + 76.0 * uTown.z));
  if (uNight > 0.0) {
    float moon = uIsSun ? 0.0 : uPower;
    float clear = uNight * (1.0 - uCover) * (1.0 - 0.85 * shine);
    vec3 way = toStars(u);
    vec2 out_ = vec2(u.x - 320.0, LEVEL - u.y) / (2.0 * ${LENS});
    float size = ${LENS} * (1.0 + dot(out_, out_)) * float(uUnit);
    // The air near the horizon takes light away.
    float air = smoothstep(0.0, 0.26, high);
    float dark = max(0.0, clear * air * (1.0 - 0.75 * uTown.z * uTown.w) * (1.0 - 1.4 * moon));
    c += milkyWayAt(way) * 0.62 * dark + smallStarsAt(way, size) * 0.85 * dark;
    c += brightStarsAt(way, size, smoothstep(0.0, 0.5, high)) * clear * (0.25 + 0.75 * air) * (1.0 - 0.45 * moon);
    if (uAurora > 0.0) c += curtainsAt(u) * uAurora * 0.62;
    // Now and then a shooting star.
    float number = floor(uTime / 37.0), age = (uTime - number * 37.0) / 0.9;
    if (age < 1.0) {
      vec2 falls = normalize(vec2(random(ivec2(int(number), 5)) - 0.5, 0.34));
      vec2 head = vec2(100.0 + 440.0 * random(ivec2(int(number), 3)), 24.0 + 90.0 * random(ivec2(int(number), 9))) + age * falls * 120.0;
      float along = dot(head - u, falls), side = length(head - u - falls * along);
      if (along > 0.0 && along < 44.0 && side < 0.8) c += vec3(0.9, 0.95, 1.0) * (1.0 - along / 44.0) * sin(age * 3.1416) * clear;
    }
  }
  c = mix(c, uGlow, shine);
  c += vec3(0.62, 0.4, 0.2) * dome * 0.5;
  vec2 q = (u - uDisc.xy) / uDisc.z;
  float open = 1.0 - smoothstep(0.25, 0.8, uCover);
  if (uIsSun) {
    float inside = (1.0 - smoothstep(1.0 - 0.5 / uDisc.z, 1.0 + 0.5 / uDisc.z, length(q))) * open;
    c = mix(c, mix(uSun, vec3(1.0, 0.99, 0.94), 0.75 * smoothstep(0.95, 0.2, length(q))), inside);
  } else if (abs(q.x) < 1.1 && abs(q.y) < 1.1) {
    vec4 moon = moonAt(q);
    c = mix(c, moon.rgb, moon.a * (0.35 + 0.65 * uNight) * open);
  }
  c = deckOver(c, p, u);
  // The town lights the deck over it from below.
  return c + vec3(0.5, 0.32, 0.16) * dome * uDeck.x * 0.55;
}

vec3 cloudsOver(vec3 c, ivec2 p, vec2 u) {
  if (p.y >= textureSize(uClouds, 0).y) return c;
  uint number = texelFetch(uClouds, ivec2(p.x + uMargin, p.y), 0).r;
  if (number == 0u) return c;
  vec4 cloud = texelFetch(uCloudColors, ivec2(int(number & 63u), 0), 0);
  // The sun lights the clouds around it, most of all through their thin edges.
  float near = uPower * (uIsSun ? 1.0 : 0.6) * exp(-length(u - uDisc.xy) / 74.0);
  cloud.rgb = mix(cloud.rgb, uGlow, near * 0.55);
  // Far away they are paler.
  cloud.rgb = mix(cloud.rgb, uBands[7], 0.45 * smoothstep(LEVEL - 90.0, LEVEL, u.y));
  return mix(c, cloud.rgb, cloud.a);
}

// ---- The land

float hillsAt(float x, float size) {
  float n = noise(vec2(x / size, uSeed)) * 0.55 + noise(vec2(x / size * 2.3, uSeed + 7.0)) * 0.28 + noise(vec2(x / size * 5.3, uSeed + 19.0)) * 0.12;
  return n + noise(vec2(x / size * 13.0, uSeed + 31.0)) * 0.05;
}

// How high the trees stand at a place, in units: round crowns side by side, in groups with gaps.
float treesAt(float x, float wide, float high, float salt) {
  float top = 0.0;
  for (int i = -1; i <= 1; i++) {
    float cell = floor(x / wide) + float(i);
    ivec2 id = ivec2(int(cell), int(salt + uSeed * 13.0));
    float group = smoothstep(0.62 - 0.5 * uLand.y, 0.8 - 0.4 * uLand.y, noise(vec2(cell * wide / 46.0, salt + uSeed)));
    float tall = high * group * (0.45 + 0.55 * random(id)) * min(1.0, uLand.y * 3.0);
    float off = (x - (cell + 0.3 + 0.4 * random(id + 9)) * wide) / (wide * 0.82);
    top = max(top, tall * sqrt(max(0.0, 1.0 - off * off)) * (0.86 + 0.28 * noise(vec2(x * 1.7, salt))));
  }
  return top;
}

// The town is highest and brightest in its middle.
float townShare(float x) { return exp(-pow((x - uTown.x) / uTown.y, 2.0)); }
float housesAt(float x) {
  if (uTown.z < 0.42) return 0.0;
  float cell = floor(x / 6.5);
  ivec2 id = ivec2(int(cell), int(uSeed * 17.0) + 5);
  float share = townShare(cell * 6.5 + 3.2);
  if (random(id) > share * 1.25 - 0.12) return 0.0;
  float tall = random(id + 21);
  return 2.5 + (6.0 + 42.0 * (uTown.z - 0.42)) * tall * tall * tall * share + 3.0 * share;
}

// The lamps of the town: small points on the line of the land. Some go out at night, and one after the other comes back.
vec3 lampsAt(vec2 u, float line, float row) {
  vec3 light = vec3(0.0);
  for (int i = -2; i <= 2; i++) {
    float cell = floor(u.x / 3.4) + float(i);
    ivec2 id = ivec2(int(cell), int(uSeed * 11.0) + int(row) * 37 + 3);
    float x = (cell + 0.15 + 0.7 * random(id)) * 3.4;
    if (random(id + 7) > townShare(x) * (0.12 + 0.8 * uTown.z)) continue;
    float turn = floor(uTime / 41.0 + random(id + 13) * 40.0);
    if (random(ivec2(int(turn), id.x + 77)) > 0.86) continue;
    float y = line + row * 1.7 + 1.2 * random(id + 17);
    float away = length((u - vec2(x, y)) * vec2(1.0, 1.1));
    vec3 tint = random(id + 31) < 0.16 ? vec3(0.8, 0.9, 1.0) : mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.85, 0.58), random(id + 5));
    light += tint * (0.45 + 0.55 * random(id + 29)) * ((1.0 - smoothstep(0.3, 0.75, away)) + 0.2 * exp(-away / 1.7));
  }
  return light;
}

// The color of a dark line of land. near: 0 is far away, 1 in front of us. white: how much snow lies here.
vec3 landColor(vec3 ground, float near, float white) {
  float day = 1.0 - uNight;
  vec3 air = mix(uBands[7], uBands[6], 0.4);
  vec3 c = ground * mix(vec3(0.34, 0.42, 0.72) * (0.16 + 0.34 * (uIsSun ? 0.0 : uPower)), vec3(0.75 + 0.55 * uPower), day);
  c = mix(c, air * mix(vec3(0.62, 0.68, 0.84), vec3(0.72, 0.8, 0.96), day), white * 0.85);
  // A low sun stands behind the land: it is only a dark shape then.
  c = mix(c, uBands[3] * vec3(0.24, 0.22, 0.3), 0.72 * uLowSun * day);
  return mix(c, air, (1.0 - near) * mix(0.56, 0.7, day));
}

vec3 waterAt(ivec2 p, vec2 u, float shore) {
  float down = u.y - shore;
  float near = clamp(down / 40.0, 0.0, 1.0);
  float gust = windAt(u.x);
  float wave = noise(vec2(u.x * mix(0.12, 0.03, near) + uTime * 0.3, u.y * mix(2.2, 0.8, near) - uTime * 0.7)) - 0.5;
  float fine = noise(vec2(u.x * mix(0.3, 0.1, near) - uTime * 0.5, u.y * mix(4.0, 1.7, near) + uTime * 0.4)) - 0.5;
  float ripple = wave * 0.65 + fine * 0.35;
  // The water shows the sky over the horizon, pulled long.
  vec2 q = vec2(u.x + ripple * 26.0 * (0.4 + gust), LEVEL - 6.0 - down * 3.4 - ripple * 30.0);
  vec3 c = deckOver(skyBand(q, p), p, q) * mix(vec3(0.62, 0.7, 0.82), vec3(0.42, 0.5, 0.66), near);
  // The path of the sun or the moon: broken pieces of light, wider toward us.
  float half_ = 6.0 + 1.1 * down + 8.0 * uLowSun;
  float path = exp(-pow((u.x - uDisc.x + ripple * 22.0) / half_, 2.0)) * uPower * (1.0 - uCover);
  float pieces = smoothstep(-0.12, 0.2, ripple + 0.18 * (random(ivec2(p.x / 5, p.y / 2)) - 0.5));
  c = mix(c, uPathColor, clamp(path * pieces * (uIsSun ? 0.9 : 1.6), 0.0, 0.92));
  // The lamps of the town stand on their heads in it.
  if (uTown.w > 0.0) c += lampsAt(vec2(u.x + ripple * 9.0, shore), shore - 0.6, 0.0) * uTown.w * exp(-down / 9.0) * smoothstep(-0.35, 0.3, ripple) * 0.75;
  if (uAurora > 0.0) c += vec3(0.08, 0.36, 0.22) * uAurora * (0.4 + ripple) * (1.0 - uCover);
  return c;
}

void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), uSize.y - 1 - int(gl_FragCoord.y));
  vec2 u = (vec2(p) + 0.5) / float(uUnit);
  bool hasWater = uLand.w > 0.5;
  float ridge = LEVEL + 1.5 - uLand.x * 62.0 * pow(hillsAt(u.x, 190.0), 1.5) - 3.0 * hillsAt(u.x + 90.0, 60.0);
  float middle = LEVEL + 4.0 - (3.0 + 12.0 * uLand.x) * hillsAt(u.x + 400.0, 130.0);
  float middleTop = middle - max(treesAt(u.x, 3.4, 5.6, 3.0), housesAt(u.x));
  float shore = LEVEL + 5.0;
  float front = (hasWater ? 350.0 : 333.0) - 11.0 * hillsAt(u.x + 900.0, 240.0);
  // Grass and bushes stand up before the sky in front of us.
  float blade = noise(vec2(u.x * 1.9 + 1.4 * windAt(u.x) * sin(uTime * 1.7 + u.x * 0.09), 5.0));
  float frontTop = front - treesAt(u.x + 70.0, 17.0, 15.0, 11.0) * 0.8 - 3.4 * blade * blade * (1.0 - 0.6 * uLand.z);

  vec3 grass = mix(vec3(0.42, 0.36, 0.22), vec3(0.15, 0.24, 0.13), min(1.0, uLand.y * 1.6));
  vec3 c;
  if (u.y > frontTop) {
    float grain = noise(u * vec2(0.9, 2.6)) * 0.6 + noise(u * vec2(3.0, 7.0)) * 0.4;
    float white = uLand.z * smoothstep(0.55 - uLand.z * 0.6, 0.75 - uLand.z * 0.5, grain) * smoothstep(-4.0, 3.0, u.y - front);
    c = landColor(grass * (0.24 + 0.28 * grain), 1.0, white);
  } else if (hasWater && u.y > shore) {
    c = mix(waterAt(p, u, shore), uMist, uMistAmount * 0.35 * smoothstep(shore + 16.0, shore, u.y));
  } else if (u.y > middleTop) {
    float grain = noise(vec2(u.x / 7.0, u.y * 1.1));
    // Without water, fields lie between the line of the trees and us.
    float field = smoothstep(middle, middle + 22.0, u.y);
    float strip = noise(vec2(u.x / 60.0 + uSeed, floor((u.y - middle) / 3.6)));
    vec3 ground = grass * mix(0.55, 0.62 + 0.4 * strip, field) * (0.8 + 0.4 * grain);
    c = landColor(ground, 0.42 + 0.4 * field, uLand.z * mix(0.45, 1.0, smoothstep(0.0, 4.0, u.y - middle)));
    // The windows of the houses.
    if (uTown.w > 0.0 && housesAt(u.x) > 4.0 && u.y < middle - 0.8) {
      ivec2 window = ivec2(int(floor(u.x / 1.5)), int(floor(u.y / 2.0)));
      vec2 inside = vec2(fract(u.x / 1.5), fract(u.y / 2.0));
      int turn = int(floor(uTime / 67.0 + random(window + 5) * 30.0));
      if (inside.x > 0.3 && inside.y > 0.35 && random(window + ivec2(turn * 7, 3)) < 0.3) c = mix(c, mix(vec3(1.0, 0.7, 0.36), vec3(0.86, 0.92, 1.0), step(0.8, random(window + 2))), uTown.w * 0.85);
    }
  } else {
    c = cloudsOver(heavenAt(p, u), p, u);
    c = boltAt(c, vec2(u.x, u.y * 0.62));
    // A far shower hangs under the deck as a grey veil.
    if (uRain > 0.0) c = mix(c, uDeckDark * 1.1, 0.4 * uRain * smoothstep(0.45, 0.8, noise(vec2((u.x + u.y * 0.22) / 74.0 - uTime * 0.012, 3.0))) * smoothstep(150.0, LEVEL, u.y));
    if (u.y > ridge) c = landColor(mix(grass, vec3(0.32, 0.32, 0.36), uLand.x) * 0.8, 0.16, uLand.z * smoothstep(0.0, 26.0, LEVEL - u.y));
  }
  if (uTown.w > 0.0 && u.y > middle - 60.0 && u.y < middle + 9.0) {
    vec3 lamps = lampsAt(u, middle + 0.3, 0.0) + lampsAt(u, middle + 0.3, 1.0) * (hasWater ? 0.0 : 1.0);
    c += lamps * uTown.w;
    // A mast with a red light, for the pilots.
    vec2 mast = vec2(uTown.x + uTown.y * 0.7, LEVEL - 9.0 - 16.0 * uTown.z);
    if (uTown.z > 0.2) c += vec3(1.0, 0.12, 0.08) * uTown.w * smoothstep(0.0, 0.5, sin(uTime * 1.9)) * exp(-length(u - mast) / 0.9);
  }
  // Mist lies on the fields in the morning, and fog takes the land first.
  float low = exp(-pow((u.y - LEVEL - 8.0) / 15.0, 2.0)) * clamp(noise(vec2(u.x / 80.0 - uTime * 0.012, u.y / 16.0)) * 2.2 - 0.6, 0.0, 1.0);
  if (u.y < frontTop) c = mix(c, uMist, 0.5 * low * uMistAmount);
  if (uFog > 0.0) {
    float thick = u.y > frontTop ? 0.34 : mix(0.74, 0.96, smoothstep(LEVEL - 230.0, LEVEL - 10.0, u.y));
    float bank = 0.85 + 0.3 * noise(vec2((u.x - uTime * 4.0) / 90.0, u.y / 34.0));
    c = mix(c, uMist, min(0.97, risenFog(u) * thick * bank));
  }
  if (uRain > 0.0) c = rainAt(c, u);
  if (uSnow > 0.0) c = snowAt(c, u);
  if (uHail > 0.0) c = hailAt(c, u);
  c = mix(c, vec3(1.0), uFlash * (0.45 + 0.55 * smoothstep(LEVEL, 40.0, u.y)));
  color = vec4(c + (random(p) - 0.5) / 255.0, 1.0);
}`;
