// Paints everything that stands still: the big painting in the light of the hour, with its season, the wind in its
// leaves, and its water. It also writes how far each pixel is, so a figure can walk behind a rock.

import { COMMON } from "./common.js";
import { SKY } from "./sky.js";

export const getLandProgram = (water) => `${COMMON}
out vec4 color;
// painting: noon in summer. bare: the same place with no leaves, or in the dry season. mask: material, depth, snow. more: see tools/painted/.
uniform sampler2D uPainting, uBare, uMask, uMore, uOld;
uniform float uScale;
uniform bool uHasBare;
uniform vec3 uPathColor;
// The season, see engine/season.js.
uniform float uFresh, uTurned, uFallen, uDry, uSnowed, uIce, uAt;
// How much of a new season has come over the old picture: 1 is all of it.
uniform float uChange;
// How dark the shadows of clouds are on the land, from 0 to 1.
uniform float uCloudShade;
// How much of the sky the fog hides, from 0 to 1.
uniform float uSkyFog;
// How strong the light waves are that the wind sends over a plain of grass: 0 is none.
uniform float uGrassWaves;
// How much loose sand the wind blows over the ground, from 0 to 1.
uniform float uSandDrift;
// How much the hot air over the ground shakes what is far away, from 0 to 1.
uniform float uHeat;
// How many of the wild flowers are open, from 0 to 1. The others show the grass beside them. Under 0: the view has only
// flowers that change their color with the season (see inSeason).
uniform float uBloom;
// How many leaves of a tree in spring are white blossom, from 0 to 1.
uniform float uBlossom;
// How much of the low plants is only gravel, from 0 to 1, where nothing grows.
uniform float uBarren;
// How much light the northern lights throw on the snow, from 0 to 1.
uniform float uGreenShine;
// The skyline of a big city far away, 1 pixel for a unit, and how much haze lies before it. uCityPlace: its middle, the
// row of its foot, how big it is, and how far away.
uniform sampler2D uCity;
uniform bool uHasCity;
uniform float uCityHaze;
uniform vec4 uCityPlace;
${SKY}
ivec2 onArt(ivec2 at) { return clamp(at, ivec2(0), ivec2(vec2(640.0, 360.0) * uScale) - 1); }
// What the water of the view paints.
bool isFluid(int kind) { return kind == WATER || kind == STREAM || kind == WETSAND || kind == COBBLES; }
int materialAt(ivec2 at) { return int(texelFetch(uMask, at, 0).r * 255.0 + 0.5); }
const vec3 SNOW_DARK = vec3(0.4, 0.51, 0.72), SNOW_MIDDLE = vec3(0.74, 0.82, 0.93), SNOW_LIGHT = vec3(0.98, 0.99, 1.0);
vec3 snowColor(float own, float mean, float face) {
  float tone = clamp(0.62 + (own - mean) * 1.5 + 0.12 * face, 0.0, 1.0);
  return tone < 0.5 ? mix(SNOW_DARK, SNOW_MIDDLE, tone * 2.0) : mix(SNOW_MIDDLE, SNOW_LIGHT, tone * 2.0 - 1.0);
}

// The noon color in this season. turn: when it turns in autumn, from 0 to 1.
vec3 inSeason(vec3 c, int kind, float turn, vec2 u) {
  float light = lightness(c);
  bool isGreen = c.g > c.r * 0.98 && c.g > c.b * 1.12;
  if (uFresh > 0.0 && isGreen && (kind == GRASS || kind == LEAF)) c = mix(c, c * vec3(1.08, 1.05, 0.8) + vec3(0.06, 0.04, 0.0), uFresh * 0.6);
  if (kind == LEAF && uTurned > 0.0) {
    // Each clump has its own yellow, orange or red.
    float own = noise(u / 26.0 + 3.0) * 0.7 + noise(u / 7.0) * 0.3;
    vec3 dark = mix(vec3(0.46, 0.27, 0.06), vec3(0.4, 0.13, 0.07), smoothstep(0.42, 0.72, own));
    vec3 bright = mix(vec3(1.0, 0.8, 0.26), vec3(0.96, 0.46, 0.17), smoothstep(0.42, 0.72, own));
    c = mix(c, mix(dark, bright, clamp((light - 0.12) / 0.55, 0.0, 1.0)), smoothstep(turn * 0.6, turn * 0.6 + 0.4, uTurned));
  }
  if (kind == LEAF && uBlossom > 0.0 && noise(u / 1.7) * 0.75 + noise(u / 6.0) * 0.25 < uBlossom) {
    c = mix(c, vec3(1.0, 0.97, 0.95) * (0.6 + 0.6 * light), 0.9);
  }
  if (kind == GRASS && uDry > 0.0 && isGreen) {
    float own = noise(u / 19.0 + 8.0);
    c = mix(c, vec3(light * 1.2 + 0.04, light * (0.92 + 0.12 * own) + 0.02, light * 0.42), uDry * (0.55 + 0.6 * own));
  }
  if (uBarren > 0.0 && (kind == GRASS || kind == LEAF || kind == FLOWER)) c = mix(c, vec3(0.94, 0.9, 0.86) * (0.12 + 0.72 * light), uBarren);
  // Flowers come in late spring, and are brown seed heads in autumn.
  if (kind == FLOWER && uBloom < 0.0) {
    c = mix(c, vec3(light * 0.62, light * 0.86, light * 0.34), 1.0 - smoothstep(0.35, 0.8, uAt + turn * 0.3));
    c = mix(c, vec3(light * 0.78, light * 0.52, light * 0.38), smoothstep(1.5, 2.1, uAt + turn * 0.3));
  }
  return c;
}

${water}
// What the wind blew here: the art pixel that shows, when it is a leaf or a blade that moved over from the left.
ivec2 swayed(ivec2 at, vec2 u) {
  float gust = windAt(u.x);
  float turn = noise(u / 13.0) * 6.2832;
  float swing = 0.5 + 0.5 * sin(uTime * 1.9 + turn - u.x * 0.035);
  // The most that something here can move, in units: the mask says how much of it.
  float most = 3.4 * (0.18 + gust) * (0.35 + 0.65 * swing) + 0.3 * swing;
  for (int i = 0; i < 2; i++) {
    float share = i == 0 ? 1.0 : 0.5;
    ivec2 other = onArt(at - ivec2(int(floor(most * share * uScale + 0.2)), noise(u / 9.0 + uTime * 0.4) > 0.6 ? 1 : 0));
    if (other == at) return at;
    float loose = texelFetch(uMore, other, 0).r;
    int kind = materialAt(other);
    if (!isFluid(kind) && loose >= share * 0.98 && loose > 0.0) return other;
  }
  return at;
}

// The nearest grass that is no flower, for a flower that is not open.
const vec2 BESIDE[13] = vec2[13](vec2(-5, 1), vec2(6, -1), vec2(-9, -2), vec2(10, 2), vec2(2, 6), vec2(-14, 3), vec2(15, -3), vec2(-22, 0), vec2(27, 1), vec2(-37, -2), vec2(48, -1), vec2(-66, 1), vec2(-110, -2));
ivec2 grassBeside(ivec2 at) {
  for (int i = 0; i < 13; i++) {
    ivec2 other = onArt(at + ivec2(BESIDE[i] * uScale));
    if (materialAt(other) == GRASS) return other;
  }
  return at;
}

// The city at a place, in the haze of the distance: its alpha is 0 where there is none.
vec4 cityAt(vec2 u) {
  float scale = uCityPlace.z;
  vec2 at = vec2(320.0, uCityPlace.y) + (u - uCityPlace.xy) / scale;
  // A small one ends in the picture. Its outer houses stand lower and lower behind the land, so it has no hard end.
  // A group of them goes down as a whole, or their roofs would slant.
  if (scale < 1.0) at.y -= floor(34.0 * smoothstep(0.5, 1.0, abs(floor(at.x / 24.0) * 24.0 + 12.0 - 320.0) / 320.0));
  if (at.x < 0.0 || at.x >= 640.0 || at.y < 0.0 || at.y >= uCityPlace.y + 1.0) return vec4(0.0);
  vec4 city = scale < 1.0 ? textureLod(uCity, at / vec2(640.0, 360.0), max(0.0, -log2(scale * uPixels))) : texelFetch(uCity, ivec2(at), 0);
  if (city.a <= 0.5) return vec4(0.0);
  vec3 c = city.rgb / city.a;
  // A lit window shines through the haze of the night.
  float lit = uNight * smoothstep(0.42, 0.7, lightness(c));
  return vec4(mix(c, uHaze, uCityHaze * (1.0 - 0.8 * lit)), 1.0);
}

// Hot air lies on the ground: just over and under the horizon, thin rows of the picture move to the sides.
vec2 inHeat(vec2 u) {
  float near = 1.0 - smoothstep(0.0, 15.0, abs(u.y - uLevel));
  if (uHeat <= 0.0 || near <= 0.0) return u;
  float shake = noise(vec2(u.x / 21.0, u.y * 0.9 + uTime * 2.6)) + noise(vec2(u.x / 8.0 + 7.0, u.y * 1.7 + uTime * 4.3)) - 1.0;
  return vec2(u.x + 1.9 * shake * near * uHeat, u.y);
}

// Loose sand runs over the ground in thin light streaks, close to the ground and faster than the ripples can follow.
vec3 sandOver(vec3 day, vec2 u, float away) {
  vec2 place = floorPlace(u.x, away);
  float gust = windAt(u.x);
  float lane = noise(vec2(place.x * 1.1 - uTime * 0.9, place.y * 7.0 + 0.5 * sin(place.x * 2.0)));
  float grain = noise(vec2(place.x * 5.0 - uTime * 3.4, place.y * 23.0));
  float streak = smoothstep(0.55, 0.85, lane * 0.62 + grain * 0.38 + 0.16 * (gust - 0.4));
  return mix(day, vec3(1.0, 0.87, 0.64) * (0.35 + 0.65 * lightness(day) / 0.75), 0.75 * streak * uSandDrift);
}

void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), uSize.y - 1 - int(gl_FragCoord.y));
  vec2 u = inHeat((vec2(p) + 0.5) / uPixels);
  ivec2 at = onArt(ivec2(u * uScale));
  gl_FragDepth = texelFetch(uMask, at, 0).g;
  // A new season comes in clumps. Until then a pixel keeps the old one.
  if (uChange < 1.0) {
    float turn = 0.5 * noise(u / 24.0) + 0.26 * noise(u / 6.0) + 0.2 * random(p) + 0.18 * u.y / 360.0;
    if (turn > 0.12 + 0.9 * uChange) {
      color = texelFetch(uOld, ivec2(gl_FragCoord.xy), 0);
      return;
    }
  }
  int still = materialAt(at);
  bool isGone = uHasBare && uFallen >= 1.0 && (still == LEAF || still == CROWN);
  if (!isFluid(still) && !isGone) at = swayed(at, u);
  vec4 mask = texelFetch(uMask, at, 0);
  vec4 more = texelFetch(uMore, at, 0);
  int kind = int(mask.r * 255.0 + 0.5);
  if (kind == CROWN) kind = uHasBare && uFallen > more.g ? SKY : LEAF;
  float likeAround = 1.0;
  if (kind == FLOWER && uBloom >= 0.0 && uBloom < 0.12 + 1.1 * more.g && !(uHasBare && uFallen > more.g)) {
    vec2 here = (vec2(at) + 0.5) / (vec2(640.0, 360.0) * uScale);
    at = grassBeside(at);
    kind = GRASS;
    // As light as the ground around the flower, also in the shade of a tree.
    vec2 there = (vec2(at) + 0.5) / (vec2(640.0, 360.0) * uScale);
    float lod = uFine ? 4.0 : 2.7;
    likeAround = clamp(lightness(textureLod(uPainting, here, lod).rgb) / max(0.05, lightness(textureLod(uPainting, there, lod).rgb)), 0.6, 1.0);
  }
  // The city stands before the sky and before the land that is farther away, and nearer land hides its foot.
  // Trees and bushes at its foot make that line uneven.
  bool isBehind = kind == SKY || mask.g > uCityPlace.w + 0.03 * (noise(vec2(u.x / 2.3, 9.0)) - 0.5);
  vec4 city = uHasCity && isBehind ? cityAt(u) : vec4(0.0);
  if (kind == SKY || city.a > 0.0) {
    // Clouds pass behind it.
    gl_FragDepth = city.a > 0.0 ? uCityPlace.w : 1.0;
    vec3 c = city.a > 0.0 ? city.rgb : skyAt(p, u);
    if (uFog > 0.0) c = mix(c, uMist, uFog * uSkyFog);
    color = vec4(c + (random(p) - 0.5) / 255.0, 1.0);
    return;
  }
  // The mask has too few steps for a level floor: there it comes from the row.
  float far = kind == WATER || kind == WETSAND || kind == COBBLES ? depthOf(floorAway(u.y)) : mask.g;
  vec2 onPainting = (vec2(at) + 0.5) / (vec2(640.0, 360.0) * uScale);
  float mean = lightness(textureLod(uPainting, onPainting, uFine ? 4.6 : 3.3).rgb);
  vec3 day = texelFetch(uPainting, at, 0).rgb * likeAround;
  // Leaves fall pixel by pixel: under them lies the painting of the bare forest, with its own autumn on the ground.
  bool isBare = uHasBare && uFallen > more.g && !isFluid(kind);
  if (isBare) {
    day = texelFetch(uBare, at, 0).rgb;
    mean = lightness(textureLod(uBare, onPainting, uFine ? 4.6 : 3.3).rgb);
  }
  vec3 c;
  if (isFluid(kind)) {
    c = inShade(waterAt(p, u, day, more, mean), u);
  } else {
    if (!isBare) day = inSeason(day, kind, more.g, u);
    if (kind == GRASS && uGrassWaves > 0.0) {
      // The wind lays the blades down, and their light sides run over the plain.
      vec2 place = floorPlace(u.x, awayOf(far));
      float gust = noise(vec2(place.x * 0.8 - uTime * 0.42, place.y * 0.35)) * 0.7 + noise(vec2(place.x * 2.6 - uTime * 1.1, place.y * 1.1)) * 0.3;
      day *= 1.0 + uGrassWaves * (smoothstep(0.42, 0.78, gust) - 0.3) * windAt(u.x);
    }
    // Only over level ground: a dune rises out of the floor.
    if (kind == SAND && uSandDrift > 0.0 && abs(far - depthOf(floorAway(u.y))) < 0.02) day = sandOver(day, u, awayOf(far));
    float face = more.b * 2.0 - 1.0;
    float own = lightness(day);
    // The mask counts to 1.2. Single pixels turn a bit earlier or later than the ones around them.
    if (uSnowed > 0.0 && uSnowed > mask.b * 1.2 + 0.07 * (random(at) - 0.5)) {
      day = snowColor(own, mean, face);
      mean = 0.74;
    }
    // Wet stone and wood are darker.
    if (uRain > 0.0 && kind != LEAF && kind != NEEDLE) day *= 1.0 - 0.16 * uRain;
    c = lightUp(day, mean, face, far);
    c = inShade(c, u);
    c = lampLight(c, day, u);
    c = beamLight(c, day, floorPlace(u.x, awayOf(far)));
    if (kind == WINDOW) c = mix(c, vec3(1.0, 0.8, 0.44) * (0.7 + 0.5 * own), uLamp);
  }
  // The snow and the ice take the color of the northern lights over them.
  if (uGreenShine > 0.0) c += vec3(0.015, 0.105, 0.055) * uGreenShine * smoothstep(0.1, 0.36, lightness(c)) * (0.6 + 0.4 * sin(u.x * 0.011 + uTime * 0.06));
  // Shadows of clouds wander over sea and land.
  float open = uBeams * (1.0 - uLowSun) * (1.0 - uCover) * uCloudShade;
  if (open > 0.0) {
    vec2 place = floorPlace(u.x, awayOf(far)) * vec2(0.55, 0.4) - vec2(uTime * 0.011, 0.0);
    float shade = smoothstep(0.52, 0.66, noise(place) * 0.72 + noise(place * 3.1 + 5.0) * 0.28);
    c *= 1.0 - vec3(0.3, 0.26, 0.17) * shade * open * (1.0 - smoothstep(0.55, 0.8, far));
  }
  c = airOver(c, far, u);
  color = vec4(c + (random(p) - 0.5) / 255.0, 1.0);
}
`;
