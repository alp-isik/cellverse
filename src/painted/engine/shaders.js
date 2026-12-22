// The programs of the graphics card. paint: turns the numbers of a frame into colors, and adds what moves everywhere at
// once: sky, wind in the leaves, water, mist, lamp light, rain and snow. show: brings that picture to the size of the
// window with sharp pixels.
// Every place in "paint" is a whole pixel of the grid, counted from the top left. u is the same place in units.

import { CLOUDS_OVER } from "./cloud-shaders.js";
import { CYCLE, FAMILY, KIND, LAYER, LAYER_SIZE } from "./numbers.js";
import { WIND_POINTS } from "./wind.js";

export const LAMPS = 4;
export const PATHS = 4;
export const RINGS = 10;

export const CORNERS = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

// Random numbers, soft edges and the wind. Also for the views that are one painting (whole/).
export const TOOLS = `// Fixed random numbers from 0 to 1.
float random(ivec2 at) {
  uvec2 q = uvec2(at + 32768) * uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return float(n >> 8) / 16777216.0;
}
float noise(vec2 at) {
  ivec2 cell = ivec2(floor(at));
  vec2 f = fract(at);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(random(cell), random(cell + ivec2(1, 0)), f.x), mix(random(cell + ivec2(0, 1)), random(cell + ivec2(1, 1)), f.x), f.y);
}
// A 4 x 4 pattern from 0 to 1, for soft edges in whole pixels.
float dither(ivec2 p) {
  int v = ((p.x ^ p.y) & 1) * 8 + (p.y & 1) * 4 + (((p.x ^ p.y) >> 1) & 1) * 2 + ((p.y >> 1) & 1);
  return (float(v) + 0.5) / 16.0;
}
// A soft amount from 0 to 1. On the coarse grid it comes in steps with a pattern between them, like the painting.
float soften(float amount, float steps, ivec2 p) {
  return uFine ? amount : floor(amount * steps + dither(p)) / steps;
}
// The middle of the painted pixel that a place lies in. What code adds to a painting has the size of its pixels too.
const float GRAIN = 1.25;
vec2 inGrain(vec2 u) { return (floor(u * GRAIN) + 0.5) / GRAIN; }
// The side that the wind blows to: 1 is right, -1 left. What drifts to the right in a pattern of noise goes to the left when
// its place is mirrored.
uniform float uWindSide;
float downwind(float x) { return uWindSide < 0.0 ? 640.0 - x : x; }
float windAt(float x) {
  float at = clamp(x / 640.0, 0.0, 1.0) * float(${WIND_POINTS - 1});
  int i = min(int(at), ${WIND_POINTS - 2});
  return mix(uWind[i], uWind[i + 1], at - float(i));
}
`;

// The values of the sky, and all that is in it but the clouds.
export const SKY_VALUES = `uniform vec3 uBands[8];
uniform vec3 uGlow, uSun;
// place: x, y and radius of the sun or the moon, in units. power: how strong its shine is.
uniform vec3 uDisc;
// The moon, also by day: x, y and radius. uMoonLook: the cosine and sine of its turn, and how red the air makes it.
uniform vec3 uMoonDisc, uMoonLook;
uniform float uPower, uLowSun, uBeams, uNight, uMoonPhase, uDark, uCover;
uniform bool uIsSun;
uniform float uAurora;
// The lightning: x, a number for its shape, and how far it has faded.
uniform vec3 uBolt;
// The deck of clouds under a covered sky: how much of the sky it closes, how far it has drifted, and its light and dark
// colors.
uniform vec2 uDeck;
uniform vec3 uDeckLight, uDeckDark;
// How clear the lumps of the deck are, from 0 (one grey sheet) to 1 (a storm), and how much darker or lighter it is.
uniform vec2 uDeckLook;
// The colors of single clouds: their foot, their body, their lit top, and the light of a low sun on them.
uniform vec3 uCloudDark, uCloudMiddle, uCloudLight, uCloudWarm;
`;

// Fog rises from the water and the ground: how much of it there is at a row, while it comes and goes. uFog: how thick it is
// in the end. uFogRise: how far it has risen, from 0 to 1.
export const FOG_RISE = `uniform float uFogRise;
float risenFog(vec2 u) {
  if (uFogRise >= 1.0) return uFog;
  float top = mix(1.2, -0.55, uFogRise);
  // Its upper edge rolls: big soft lumps with small ones on them, that move with the air.
  vec2 at = vec2((downwind(u.x) - uTime * 7.0) / 62.0, u.y / 26.0 + uTime * 0.12);
  float bank = 0.6 * noise(at) + 0.28 * noise(at * 2.3 + 9.0) + 0.12 * noise(at * 5.1) - 0.5;
  return uFog * smoothstep(top - 0.08, top + 0.3, u.y / 360.0 + 0.42 * bank);
}
`;

// The painted city far away: the strip of its houses, and where it stands. uCityPlace: its left end, the row of its foot, how wide
// it is and how far away. uCityHaze: how much air lies before it. uCityLit: how many windows are lit, and uCityCame:
// how much of the city is there already, both from 0 to 1.
export const CITY = `uniform sampler2D uCity, uCityMask;
uniform bool uHasCity;
uniform vec4 uCityPlace;
uniform float uCityHaze, uCityLit, uCityCame;
// The city at a place of the picture, in the light of the hour and in its haze: its alpha is 0 where there is none.
vec4 cityAt(vec2 u) {
  vec2 size = vec2(textureSize(uCity, 0));
  vec2 at = vec2((u.x - uCityPlace.x) / uCityPlace.z, 1.0 - (uCityPlace.y - u.y) / (uCityPlace.z * size.y / size.x));
  if (at != clamp(at, 0.0, 1.0) || random(ivec2(floor(u * uCityPixels))) >= uCityCame) return vec4(0.0);
  // One pixel of the picture is one of the painting, or a mean of some.
  float smaller = max(0.0, log2(size.x / (uCityPlace.z * uCityPixels)));
  vec4 city = textureLod(uCity, at, smaller);
  if (city.a < 0.5) return vec4(0.0);
  vec4 mask = textureLod(uCityMask, at, 0.0);
  vec3 c = city.rgb;
  float light = dot(c, vec3(0.3, 0.59, 0.11));
  vec3 low = uBands[6] / max(0.2, dot(uBands[6], vec3(0.3, 0.59, 0.11)));
  c = mix(c, light * low, 0.55 * uLowSun);
  c = mix(c, mix(c, vec3(light), 0.5) * 0.9, uCover);
  c = mix(c, light * vec3(0.17, 0.2, 0.36) + vec3(0.01, 0.015, 0.04), uNight);
  c = mix(c, uBands[7], clamp(uCityHaze * (0.62 + 0.76 * mask.g) + 0.14 * uLowSun + 0.2 * uCover, 0.0, 0.94) * (1.0 - 0.45 * uNight));
  // Each window has an hour of its own. A lit one shines through the air.
  float own = random(ivec2(at * size / 3.0));
  float dark = clamp(1.6 * uNight + 0.5 * uLowSun + 0.35 * uCover, 0.0, 1.0);
  if (mask.r > 0.5 && own < uCityLit) c = mix(c, mix(vec3(1.0, 0.76, 0.42), vec3(0.95, 0.93, 0.86), step(0.8, random(ivec2(at * size / 3.0) + 9))), dark * (1.0 - 0.5 * uCityHaze));
  return vec4(c, 1.0);
}
`;

export const SKY_PARTS = `// The colors from the top to the horizon, with no step between them.
vec3 skyBand(vec2 u, ivec2 p) {
  float at = clamp(u.y / float(uHorizon), 0.0, 1.0) * 7.0;
  if (!uFine) at = floor(at * 4.0 + 0.3 + 0.4 * dither(p)) / 4.0;
  int i = min(6, int(at));
  float t = clamp(at - float(i), 0.0, 1.0);
  vec3 a = uBands[max(0, i - 1)], b = uBands[i], c = uBands[i + 1], d = uBands[min(7, i + 2)];
  return 0.5 * (2.0 * b + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t + (3.0 * b - a - 3.0 * c + d) * t * t * t);
}

// The shine around the sun or the moon, from 0 to 1. A low sun also lights the air along the horizon.
float shineAt(vec2 u) {
  float away = max(0.0, length(u - uDisc.xy) - uDisc.z);
  float shine = 0.5 * exp(-away / 6.0) + 0.34 * exp(-away / 24.0) + 0.2 * exp(-away / 85.0);
  if (uIsSun) shine += 0.3 * uLowSun * exp(-abs(u.y - 140.0) / 24.0) * exp(-abs(u.x - uDisc.x) / 190.0);
  return min(1.0, shine * uPower);
}

// The milky way, on dark clear nights: a soft band of clouds of light with dark lanes in it.
float milkyWay(vec2 u) {
  vec2 q = vec2(u.x * 0.86 + u.y * 0.62, u.y * 0.86 - u.x * 0.5);
  // The place itself is pulled around by noise, so nothing in it is round.
  vec2 pull = vec2(noise(q / 31.0), noise(q / 31.0 + 40.0)) - 0.5;
  vec2 w = q + pull * 18.0 + (vec2(noise(q / 9.0 + 9.0), noise(q / 9.0 + 70.0)) - 0.5) * 5.0;
  float across = (w.y + 92.0) / 42.0;
  float cloud = noise(w / 22.0) * 0.45 + noise(w / 9.0) * 0.32 + noise(w / 4.0) * 0.23;
  float lane = 1.0 - 0.85 * exp(-pow((across - 0.1) / 0.16, 2.0)) * smoothstep(0.25, 0.7, noise(w / vec2(38.0, 20.0) + 7.0));
  return exp(-across * across * 1.5) * pow(cloud, 1.5) * 1.25 * lane;
}

vec3 starsAt(vec2 u, ivec2 p, float way) {
  vec3 light = vec3(0.0);
  int size = 7 * uUnit;
  ivec2 cell = p / size;
  float chance = random(cell);
  float height = 1.0 - smoothstep(60.0, 150.0, u.y);
  if (chance < (0.1 + 0.5 * way) * height) {
    ivec2 at = cell * size + 1 + ivec2(vec2(random(cell + 91), random(cell + 37)) * float(size - 3));
    float bright = 0.35 + 0.65 * random(cell + 11);
    float twinkle = 0.72 + 0.28 * sin(uTime * (1.2 + 2.0 * random(cell + 5)) + chance * 90.0);
    ivec2 away = abs(p - at);
    vec3 tint = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.92, 0.76), random(cell + 71));
    if (away == ivec2(0)) light = tint * bright * twinkle;
    else if (bright > 0.93 && (away.x + away.y == 1 || (uFine && min(away.x, away.y) == 0 && away.x + away.y == 2))) light = tint * twinkle * (away.x + away.y == 1 ? 0.42 : 0.16);
  }
  // Now and then a shooting star.
  float number = floor(uTime / 41.0);
  float age = (uTime - number * 41.0) / 0.8;
  if (age < 1.0) {
    vec2 head = vec2(160.0 + 400.0 * random(ivec2(int(number), 3)), 14.0 + 40.0 * random(ivec2(int(number), 9))) + age * vec2(-74.0, 34.0);
    vec2 way2 = normalize(vec2(74.0, -34.0));
    float along = dot(u - head, way2);
    float side = length(u - head - way2 * along);
    if (along > 0.0 && along < 26.0 && side < 0.7) light += vec3(0.9, 0.95, 1.0) * (1.0 - along / 26.0) * (1.0 - age);
  }
  return light;
}

// The disc of the moon in its phase: grey seas, a few craters, and a hint of its dark side.
vec4 moonAt(vec2 q) {
  float inside = 1.0 - smoothstep(0.97, 1.03, length(q));
  if (inside <= 0.0) return vec4(0.0);
  float side = uMoonPhase < 0.5 ? 1.0 : -1.0;
  float edge = sqrt(max(0.0, 1.0 - q.y * q.y)) * cos(uMoonPhase * 6.2832) * 1.0;
  float lit = smoothstep(-0.06, 0.1, q.x * side - edge);
  // The seas run into each other, and their shores are uneven.
  vec2 w = q + 0.22 * (vec2(noise(q * 4.0 + 3.0), noise(q * 4.0 + 31.0)) - 0.5);
  float seas = exp(-6.0 * dot(w - vec2(-0.34, -0.26), w - vec2(-0.34, -0.26))) + exp(-9.0 * dot(w - vec2(0.14, -0.4), w - vec2(0.14, -0.4))) + 0.9 * exp(-9.0 * dot(w - vec2(-0.3, 0.2), w - vec2(-0.3, 0.2))) + 0.8 * exp(-12.0 * dot(w - vec2(0.42, -0.08), w - vec2(0.42, -0.08)));
  float crater = smoothstep(0.1, 0.05, length(q - vec2(0.16, 0.62))) * 0.6;
  vec3 c = mix(vec3(0.97, 0.95, 0.88), vec3(0.72, 0.73, 0.74), smoothstep(0.42, 0.85, seas) * 0.72 + 0.12 * noise(q * 7.0 + 20.0));
  c = mix(c, vec3(1.0), crater * 0.5);
  c *= 1.0 - 0.18 * dot(q, q);
  c *= mix(vec3(1.0), vec3(1.0, 0.72, 0.46), uMoonLook.z);
  return vec4(c, inside * mix(0.035, 1.0, lit));
}
bool isOnMoon(vec2 u) { return length(u - uMoonDisc.xy) < uMoonDisc.z; }
// The moon before the sky c. By day it is only a bit lighter than the blue. open: how much of the sky is not covered.
vec3 moonOver(vec3 c, vec2 u, float open) {
  vec2 q = (u - uMoonDisc.xy) / uMoonDisc.z;
  if (dot(q, q) > 1.2) return c;
  vec4 moon = moonAt(vec2(uMoonLook.x * q.x + uMoonLook.y * q.y, uMoonLook.x * q.y - uMoonLook.y * q.x));
  float dark = smoothstep(0.0, 0.5, uNight);
  vec3 pale = 1.0 - (1.0 - c) * (1.0 - 0.62 * moon.rgb * smoothstep(0.2, 0.95, moon.a));
  return mix(c, mix(pale, moon.rgb, dark), mix(1.0, moon.a, dark) * smoothstep(1.03, 0.97, length(q)) * open);
}

// The northern lights: one curtain that bends across the sky, with a bright lower edge and thin rays that fade upward,
// green below and violet on top. The rays flicker slowly.
vec3 auroraAt(vec2 u) {
  float x = u.x * 0.5;
  float edge = 84.0 + 18.0 * sin(x * 0.017 + uTime * 0.03) + 8.0 * sin(x * 0.047 - uTime * 0.05) + 5.0 * noise(vec2(x / 9.0, uTime * 0.1));
  float ray = 0.45 * noise(vec2(u.x / 2.6, uTime * 0.35)) + 0.55 * noise(vec2(u.x / 11.0 + 50.0, uTime * 0.22));
  float up = (edge - u.y) / (30.0 + 62.0 * ray);
  // Where the curtain bends, we look along its fold: there it is brighter.
  float fold = 0.55 + 0.45 * sin(x * 0.021 + uTime * 0.06) * sin(x * 0.043 - uTime * 0.04);
  float light = up < 0.0 ? exp(up * 26.0) : exp(-up * 2.4) * (1.0 - smoothstep(0.55, 1.25, up));
  float rim = exp(-abs(edge - 1.5 - u.y) / 2.2);
  vec3 tint = mix(vec3(0.24, 0.95, 0.58), vec3(0.58, 0.36, 0.95), smoothstep(0.3, 1.0, up));
  return (tint * light * (0.35 + 0.65 * ray) + vec3(0.45, 1.0, 0.72) * rim * 0.45) * fold;
}

// A bolt of lightning, far away: a line that jumps from side to side on its way down.
vec3 boltAt(vec3 c, vec2 u) {
  if (uBolt.z <= 0.0 || u.y < 60.0) return c;
  if (uBolt.y < 0.0) return c;
  float x = uBolt.x + 30.0 * (noise(vec2(u.y / 11.0, uBolt.y)) - 0.5) + 9.0 * (noise(vec2(u.y / 3.0, uBolt.y + 9.0)) - 0.5);
  float away = abs(u.x - x);
  return mix(c, vec3(1.0, 0.98, 0.91), uBolt.z * min(1.0, smoothstep(1.3, 0.5, away) + 0.35 * exp(-away / 6.0)));
}

// The deck of clouds of a covered sky. While the sky covers itself, lumps grow until the last blue holes close. Thick parts
// are dark, thin ones let light through. High over us the lumps are big, and toward the horizon they get flat.
float puffAt(vec2 q) { return abs(2.0 * noise(q) - 1.0); }
float lumpsAt(vec2 q) {
  float big = 0.62 * noise(q * 0.8) + 0.38 * noise(q * 1.9 + 11.0);
  return big * 0.72 + 0.16 * puffAt(q * 2.6 + 5.0) + 0.08 * puffAt(q * 5.7 + 2.0) + 0.04 * puffAt(q * 12.0);
}
${CLOUDS_OVER}vec3 deckOver(vec3 c, ivec2 p, vec2 place) {
  if (uDeck.x <= 0.0) return c;
  vec2 u = inGrain(place);
  // Over a covered sky with no storm the lumps are bigger and calmer.
  float high = max(0.0, float(uHorizon) - u.y);
  float row = -4.6 * log(high + 41.0);
  // 2 layers go at their own speed, so the shapes slowly turn over in themselves.
  vec2 bend = vec2(noise(vec2(u.x / 120.0 - uDeck.y * 0.009, row * 0.9)), noise(vec2(u.x / 140.0 - uDeck.y * 0.013, row * 0.9 + 17.0))) - 0.5;
  vec2 at = vec2(u.x / 92.0 - uDeck.y * 0.0062, row) + bend * vec2(0.9, 0.7);
  float thick = lumpsAt(at);
  float open = mix(0.74, 0.04, uDeck.x);
  // A closed deck has no hole left.
  float cover = max(smoothstep(open, open + 0.09, thick), smoothstep(0.9, 1.0, uDeck.x));
  if (cover <= 0.0) return c;
  // Light comes from over it: the side of a lump that looks up is light.
  float side = thick - lumpsAt(at + vec2(0.03, -0.16));
  float dark = 0.12 + 1.25 * (thick - 0.28) * uDeck.x + 0.32 * smoothstep(open + 0.05, open + 0.4, thick) - 1.7 * side;
  dark = max(0.0, dark + 0.16 * (high / float(uHorizon) - 0.6));
  // Never quite dark, so also the thickest parts keep their shape.
  dark = 1.15 * dark / (0.35 + dark) - 0.06;
  dark = mix(0.5 + 0.55 * (thick - 0.45), dark, uDeckLook.x) + uDeckLook.y;
  dark = floor(dark * 12.0 + 0.5 + 0.7 * (dither(p) - 0.5)) / 12.0;
  vec3 deck = mix(uDeckLight, uDeckDark, dark);
  // Near the sun its thin edges glow.
  deck = mix(deck, uGlow, 0.5 * exp(-length(u - uDisc.xy) / 60.0) * uPower * (1.0 - dark));
  // The light of the city lies under it, and lightning lights it from inside.
  deck += cityOn(place) * (0.5 + 0.6 * dark);
  if (uBolt.z > 0.0) deck += vec3(0.5, 0.52, 0.62) * uBolt.z * exp(-pow((u.x - uBolt.x) / 120.0, 2.0)) * (0.25 + 0.9 * max(0.0, thick - 0.25));
  // Far away the air makes it pale.
  deck = mix(deck, mix(uBands[7], uDeckLight, 0.4), 0.6 * smoothstep(46.0, 0.0, high));
  return mix(c, deck, cover * 0.97);
}

// The sky with no clouds: the stars, the milky way, the northern lights, and the sun or the moon. high: the place of the
// milky way and the northern lights, for a view that stretches them.
vec3 openSkyAt(ivec2 p, vec2 u, vec2 high) {
  vec3 c = skyBand(u, p);
  float shine = soften(shineAt(u), 9.0, p) * (1.0 - 0.45 * hiddenSun());
  if (uNight > 0.0) {
    float way = uDark > 0.0 ? milkyWay(high) * uDark : 0.0;
    c += vec3(0.42, 0.48, 0.66) * soften(way, 8.0, p) * 0.5;
    if (!isOnMoon(u)) c += starsAt(u, p, way) * uNight * (1.0 - uCover) * (1.0 - 0.8 * shine);
    if (uAurora > 0.0) c += auroraAt(high) * uAurora * 0.62;
  }
  c = mix(c, uGlow, shine);
  // Fog leaves a pale disc, and a covered sky hides it.
  float open = 1.0 - smoothstep(0.25, 0.8, uCover);
  c = moonOver(c, inGrain(u), open);
  if (uIsSun) {
    vec2 q = (inGrain(u) - uDisc.xy) / uDisc.z;
    float edge = uFine ? 0.5 / uDisc.z : 0.01;
    float inside = (1.0 - smoothstep(1.0 - edge, 1.0 + edge, length(q))) * open;
    c = mix(c, mix(uSun, vec3(1.0, 0.99, 0.94), 0.75 * smoothstep(0.95, 0.2, length(q))), inside);
  }
  return deckOver(cloudsOver(c, p, u), p, u);
}

`;

// Rain, snow and hail in front of everything.
export const FALLING_WEATHER = `// How far a drop goes to the side for each unit that it falls (see getFallSlant in lights.js), and how far the wind has blown
// the flakes since the start.
uniform float uSlant, uBlown;
vec3 rainAt(vec3 c, vec2 u) {
  vec3 water = vec3(0.78, 0.84, 0.92) * (0.35 + 0.65 * (1.0 - uNight));
  // Drizzle: many small drops that fall slowly and drift far. It is also the first of every rain.
  // Then drops at 3 distances, and the more of them the harder it rains.
  for (int i = 0; i < 4; i++) {
    float near = float(i);
    bool isFine = i == 0;
    float share = isFine ? 0.62 * smoothstep(0.0, 0.2, uRain) * (1.0 - 0.6 * smoothstep(0.3, 0.7, uRain)) : 0.8 * smoothstep(0.1 + 0.08 * near, 1.05, uRain);
    if (share <= 0.0) continue;
    float x = u.x - u.y * uSlant * (isFine ? 1.7 : 1.12 - 0.08 * near) + 900.0;
    float width = isFine ? 3.2 : 2.6 + 2.6 * near;
    int column = int(floor(x / width));
    float height = isFine ? 19.0 : 26.0 + 22.0 * near;
    float fall = u.y / height - uTime * (isFine ? 4.3 : 6.6 + 0.4 * near) + random(ivec2(column, 3 + i)) * 40.0;
    float drop = random(ivec2(column, int(floor(fall)) + 100 * i));
    if (drop >= share) continue;
    float along = fract(fall), long_ = isFine ? 0.16 : 0.34;
    float side = abs(fract(x / width) - 0.2 - 0.6 * random(ivec2(column + 71, int(floor(fall))))) * width;
    if (along < long_ && side < (isFine ? 0.42 : 0.26 + 0.07 * near)) c = mix(c, water, (isFine ? 0.42 : 0.1 + 0.075 * near) * (0.35 + 1.3 * along / long_));
  }
  return c;
}

vec3 snowAt(vec3 c, vec2 u) {
  vec3 white = mix(vec3(0.97, 0.98, 1.0), vec3(0.42, 0.47, 0.62), uNight);
  // Heavy snow is a thick crowd of small far flakes, with some big ones before them.
  for (int i = 0; i < 6; i++) {
    float near = float(i) - 2.0;
    bool isCrowd = i < 2;
    float share = isCrowd ? 0.95 * smoothstep(0.3, 1.0, uSnow) : 0.78 * uSnow;
    if (share <= 0.0) continue;
    float size = isCrowd ? 5.0 + 3.0 * float(i) : 13.0 + 7.0 * near;
    vec2 at = u + vec2(-uBlown * (isCrowd ? 4.0 + 2.0 * float(i) : 6.0 + 5.0 * near), -uTime * (isCrowd ? 9.0 + 3.0 * float(i) : 11.0 + 8.0 * near)) + near * 31.0;
    ivec2 cell = ivec2(floor(at / size));
    if (random(cell) > share) continue;
    vec2 middle = (vec2(cell) + 0.2 + 0.6 * vec2(random(cell + 9), random(cell + 23))) * size;
    middle.x += 2.2 * sin(uTime * 0.9 + random(cell + 3) * 6.3);
    // A flake is a few painted pixels, and it falls softly.
    float away = length(floor((at - middle) * GRAIN + 0.5) / GRAIN);
    float radius = isCrowd ? 0.3 + 0.12 * float(i) : 0.36 + 0.22 * near;
    c = mix(c, white, step(away, radius) * (isCrowd ? 0.55 + 0.1 * float(i) : 0.62 + 0.1 * near));
  }
  return c;
}

// Stones of ice: fast, white and a bit bigger than a drop.
vec3 hailAt(vec3 c, vec2 u) {
  for (int i = 0; i < 2; i++) {
    float near = float(i);
    float x = u.x - u.y * uSlant * 0.7 + 900.0;
    float width = 9.0 + 7.0 * near;
    int column = int(floor(x / width));
    float height = 58.0 + 26.0 * near;
    float fall = u.y / height - uTime * (4.6 + 1.2 * near) + random(ivec2(column, 31 + i)) * 40.0;
    float stone = random(ivec2(column, int(floor(fall)) + 300 * (i + 1)));
    vec2 away = vec2((fract(x / width) - 0.2 - 0.6 * stone) * width, (fract(fall) - 0.5) * height);
    // It is so fast that we see a short line with a bright end.
    float tail = smoothstep(-5.0 - 3.0 * near, 0.0, away.y);
    bool isStone = length(away) < 0.5 + 0.25 * near;
    if (stone < uHail * 0.62 && (isStone || away.y < 0.0 && tail > 0.0 && abs(away.x) < 0.3 + 0.2 * near)) c = mix(c, mix(vec3(1.0), vec3(0.5, 0.55, 0.7), uNight), isStone ? 0.9 : 0.4 * tail);
  }
  return c;
}

`;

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

// Brings the picture to the window. Each pixel stays sharp, with only its edge soft where the size does not fit.
// uCut: the left and top edge of the shown part, and its size, in pixels of the picture. uFade: how much of the picture shows
// over the one before it (uOld), from 0 to 1.
export const SHOW = `#version 300 es
precision highp float;
uniform sampler2D uPicture, uOld;
uniform float uFade;
uniform vec4 uCut;
uniform vec2 uWindow;
out vec4 color;
vec3 pictureAt(vec2 place) {
  vec3 c = texture(uPicture, place).rgb;
  return uFade < 1.0 ? mix(texture(uOld, place).rgb, c, uFade) : c;
}
void main() {
  vec2 size = vec2(textureSize(uPicture, 0));
  vec2 zoom = uWindow / uCut.zw;
  vec2 at = uCut.xy + vec2(gl_FragCoord.x, uWindow.y - gl_FragCoord.y) / zoom;
  at.y = max(at.y, 0.5);
  vec2 f = fract(at);
  vec2 edge = clamp(f * zoom, 0.0, 0.5) + clamp((f - 1.0) * zoom + 0.5, 0.0, 0.5);
  vec2 place = (floor(at) + edge) / size;
  place.y = 1.0 - place.y;
  vec3 c = pictureAt(place);
  // Over the top edge the sky goes on. One pixel of it would run up as a stripe, so there its neighbors are mixed.
  if (uCut.y + (uWindow.y - gl_FragCoord.y) / zoom.y < 0.0) {
    for (int i = 1; i <= 8; i++) c += pictureAt(place + vec2(float(i) * 0.006, 0.0)) + pictureAt(place - vec2(float(i) * 0.006, 0.0));
    c /= 17.0;
  }
  color = vec4(c, 1.0);
}`;
