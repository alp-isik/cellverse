// The sky and what is in the air, for the programs of all painted views: the light, the moon, the northern lights, the deck of
// clouds, fog, rain and snow, and the city far away.

import { CLOUDS_OVER } from "./cloud-shaders.js";
import { STAR_SKY } from "./star-sky.js";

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
// The season of its trees and roofs: how many leaves are yellow, how many have fallen, and how much snow lies, from 0 to 1.
uniform vec3 uCitySeason;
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
  bool isTree = c.g > c.r * 1.04 && c.g > c.b * 1.3;
  if (isTree) c = mix(mix(c, light * vec3(1.6, 1.15, 0.4), 0.7 * uCitySeason.x), light * vec3(0.95, 0.82, 0.72), 0.85 * uCitySeason.y);
  // Snow lies on the trees, on the roofs of tiles, and on all that has only the sky over it.
  if (uCitySeason.z > 0.0) {
    bool isRoof = c.r > c.g * 1.3 && c.r > 0.4;
    bool isTop = textureLod(uCity, at - vec2(0.0, 3.0 / size.y), smaller).a < 0.5;
    if (isTree || isRoof || isTop) c = mix(c, vec3(0.86, 0.9, 0.97) * (0.55 + 0.6 * light), uCitySeason.z * (isTop ? 0.9 : 0.72));
    light = dot(c, vec3(0.3, 0.59, 0.11));
  }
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

export const SKY_PARTS = `${STAR_SKY}
// The colors from the top to the horizon, with no step between them.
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

// The rays of the northern lights beside each other. Each one jumps up at once, fades, and comes back at another place, as bright
// as chance makes it. wide: the room of one, in units. pace: how many each room has in a second.
float raysAt(float x, float wide, float pace, int salt) {
  float light = 0.0;
  float room = floor(x / wide);
  for (int i = -1; i <= 1; i++) {
    ivec2 id = ivec2(int(room) + i, salt);
    float age = uTime * pace + random(id) * 9.0;
    ivec2 turn = id + ivec2(0, int(floor(age)) * 7);
    float bright = random(turn + 3);
    float away = (x / wide - room - float(i) - random(turn + 11)) / (0.16 + 0.3 * random(turn + 19));
    light += bright * bright * smoothstep(0.0, 0.1, fract(age)) * smoothstep(1.0, 0.2, fract(age)) * exp(-away * away);
  }
  return min(1.0, light);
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
  // It is there only in patches that come and go, and a part of one flares up for some seconds.
  fold *= smoothstep(0.34, 0.6, noise(vec2(u.x / 110.0 + 5.0, uTime * 0.035))) * (0.7 + 0.8 * noise(vec2(u.x / 48.0 - uTime * 0.22, uTime * 0.19)));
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
// northern lights, for a view that stretches them.
vec3 openSkyAt(ivec2 p, vec2 u, vec2 high) {
  vec3 c = skyBand(u, p);
  float shine = soften(shineAt(u), 9.0, p) * (1.0 - 0.45 * hiddenSun());
  if (uNight > 0.0) {
    float clear = uNight * (1.0 - uCover) * (1.0 - 0.8 * shine);
    if (!isOnMoon(u)) c += starsAt(u, clear, uDark, 1.0 - u.y / float(uHorizon)) + shootingStarAt(u) * clear;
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
