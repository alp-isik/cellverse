// Paints everything that stands still: the big painting in the light of the hour, with its season, the wind in its
// leaves, and its water. It also writes how far each pixel is, so a figure can walk behind a rock.

import { CITY } from "../../engine/shader-sky.js";
import { COMMON } from "./common.js";
import { SKY } from "./sky.js";

// The most street lamps of a view.
const STREET_LAMPS = 24;

// The text of a program. water: the code of the water of a view (sea.js and others), or null for the program of the sky and all that
// stands, which is the same for every view. A Windows PC takes about 4 seconds to compile each one, and does it at the same time.
export const getLandProgram = (water) => `${COMMON}
#define IS_WATER ${water === null ? 0 : 1}
const float uCityPixels = 2.4;
out vec4 color;
// painting: noon in summer. bare: the same place with no leaves, or in the dry season. mask: material, depth, snow. more: see tools/painted/.
uniform sampler2D uPainting, uBare, uMask, uMore;
uniform float uScale;
uniform bool uHasBare;
// The bare trees move in the wind too.
uniform bool uHasLooseTwigs;
uniform vec3 uPathColor;
// The season, see engine/season.js.
uniform float uFresh, uTurned, uFallen, uDry, uSnowed, uIce, uAt;
// How dark the shadows of clouds are on the land, from 0 to 1.
uniform float uCloudShade;
// How far the wind has carried the shadows of the clouds (across and away, in bottoms), and how much of the sky the clouds fill.
uniform vec3 uCloudDrift;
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
uniform vec3 uBlossomColor;
// Only a tree nearer than this depth has the blossom, and red berries in autumn: how many of its leaves, from 0 to 1.
uniform float uBlossomFar, uBerries;
// How many trees turn orange and red in autumn, and not only yellow, from 0 to 1.
uniform float uAutumnRed;
// How dark the gaps between the leaves stay in autumn and in blossom, from 0 to 1. At 0 they have nearly the color of the leaves.
uniform float uLeafShade;
// How far the cold months are, from 0 to 1, where the trees lose their leaves.
uniform float uWinter;
// How much of the low plants is only gravel, from 0 to 1, where nothing grows.
uniform float uBarren;
// How many of the windows have a light on, from 0 to 1: each one has its own moment (green of uMore). Over 1: all of them.
uniform float uLitWindows;
// How strong the light is that shines on a building at night, from 0 to 1. Green of uMore: how much of it each stone gets.
uniform float uFloodLight;
// Two colors of it: one for the stones that get more than half of it, and one for the others.
uniform vec3 uFloodColor, uFloodSoft;
// A tower of open steel that shines from inside: how far away it is (a depth, under 0: none), its color, and how strong it shines, from
// 0 to 1. Green of uMore: how much of the light each beam gets.
uniform float uSteelFar, uSteelShine;
uniform vec3 uSteelColor;
// How many windows of the homes and of the offices have a light on, and how bright the big halls behind glass are, from 0 to 1. Under 0: the view
// has only one sort of windows (uLitWindows).
uniform vec3 uLitSorts;
// Street lamps: x, y, how far the light reaches, and how far away it stands (a depth). Under 0.5: no lamp.
uniform vec4 uStreetLamps[${STREET_LAMPS}];
uniform vec3 uStreetColor;
// How much higher the water stands than at low tide, as a share of our height over it. What stands in it goes under.
uniform float uTide;
// How much light the northern lights throw on the snow, from 0 to 1.
uniform float uGreenShine;
// The program of the water is not there yet: the land shows the water as it is painted, with so much ice on it.
uniform bool uIsWaterStill;
uniform float uStillIce;
${CITY}
// How clear the city is in the water under it, from 0 to 1.
uniform float uCityMirror;
${SKY}
ivec2 onArt(ivec2 at) { return clamp(at, ivec2(0), ivec2(vec2(640.0, 360.0) * uScale) - 1); }
// What the water of the view paints.
// Things that are nearer than this, in bottoms, stand on land.
const float NEAREST_IN_WATER = 3.5;
bool isFluid(int kind) { return kind == WATER || kind == STREAM || kind == WETSAND || kind == COBBLES; }
// The mask in this season: leaves that hang before far land are nearer than that land.
uniform float uLeavesDepth;
vec4 maskAt(ivec2 at) {
  vec4 mask = texelFetch(uMask, at, 0);
  int kind = int(mask.r * 255.0 + 0.5);
  if (kind != NEARLEAF && kind != LITLEAF) return mask;
  bool isBare = uHasBare && uFallen > texelFetch(uMore, at, 0).g;
  return vec4(float(isBare && kind == LITLEAF ? WINDOW : LEAF) / 255.0, isBare ? mask.g : uLeavesDepth, mask.ba);
}
int materialAt(ivec2 at) { return int(maskAt(at).r * 255.0 + 0.5); }
const vec3 SNOW_DARK = vec3(0.4, 0.51, 0.72), SNOW_MIDDLE = vec3(0.74, 0.82, 0.93), SNOW_LIGHT = vec3(0.98, 0.99, 1.0);
vec3 snowColor(float own, float mean, float face) {
  float tone = clamp(0.62 + (own - mean) * 1.5 + 0.12 * face, 0.0, 1.0);
  return tone < 0.5 ? mix(SNOW_DARK, SNOW_MIDDLE, tone * 2.0) : mix(SNOW_MIDDLE, SNOW_LIGHT, tone * 2.0 - 1.0);
}

// The noon color in this season. turn: when it turns in autumn, from 0 to 1.
vec3 inSeason(vec3 c, int kind, float turn, vec2 u, float far) {
  float light = lightness(c);
  bool isGreen = c.g > c.r * 0.98 && c.g > c.b * 1.12;
  if (uFresh > 0.0 && isGreen && (kind == GRASS || kind == LEAF)) c = mix(c, c * vec3(1.08, 1.05, 0.8) + vec3(0.06, 0.04, 0.0), uFresh * 0.6);
  if (kind == LEAF && uTurned > 0.0) {
    // Each clump has its own yellow, orange or red.
    float own = noise(u / 26.0 + 3.0) * 0.7 + noise(u / 7.0) * 0.3;
    float red = smoothstep(0.42, 0.72, own) * uAutumnRed;
    vec3 dark = mix(vec3(0.46, 0.27, 0.06), vec3(0.4, 0.13, 0.07), red);
    vec3 bright = mix(vec3(1.0, 0.8, 0.26), vec3(0.96, 0.46, 0.17), red);
    vec3 leaf = mix(dark, bright, clamp((light - 0.12) / 0.55, 0.0, 1.0)) * mix(1.0, smoothstep(0.0, 0.26, light), uLeafShade);
    c = mix(c, leaf, smoothstep(turn * 0.6, turn * 0.6 + 0.4, uTurned));
  }
  // Where the view has no painting of its bare trees, the crowns get the color of their twigs.
  if (kind == LEAF && !uHasBare && uFallen > turn * 0.9) {
    c = mix(vec3(0.17, 0.14, 0.14), vec3(0.6, 0.52, 0.47), clamp((light - 0.08) / 0.62, 0.0, 1.0));
  }
  if (kind == LEAF && far <= uBlossomFar && uBlossom > 0.0 && noise(u / 1.7) * 0.75 + noise(u / 6.0) * 0.25 < uBlossom) {
    c = mix(c, uBlossomColor * (0.6 * mix(1.0, smoothstep(-0.04, 0.22, light), uLeafShade) + 0.6 * light), 0.9);
  }
  if (kind == LEAF && far <= uBlossomFar && uBerries > 0.0 && random(ivec2(floor(u / 0.84))) < 0.14 * uBerries * step(0.5, noise(u / 5.0 + 40.0))) {
    c = vec3(0.82, 0.12, 0.09) * (0.55 + 0.9 * light);
  }
  if (kind == GRASS && uDry > 0.0 && isGreen) {
    float own = noise(u / 19.0 + 8.0);
    c = mix(c, vec3(light * 1.2 + 0.04, light * (0.92 + 0.12 * own) + 0.02, light * 0.42), uDry * (0.55 + 0.6 * own));
  }
  // What stays green is duller in the cold months.
  if (kind == NEEDLE || kind == GRASS) c = mix(c, light * vec3(1.02, 1.0, 0.8), 0.62 * uWinter);
  if (uBarren > 0.0 && (kind == GRASS || kind == LEAF || kind == FLOWER)) c = mix(c, vec3(0.94, 0.9, 0.86) * (0.12 + 0.72 * light), uBarren);
  // Flowers come in late spring, and are brown seed heads in autumn.
  if (kind == FLOWER && uBloom < 0.0) {
    c = mix(c, vec3(light * 0.62, light * 0.86, light * 0.34), 1.0 - smoothstep(0.35, 0.8, uAt + turn * 0.3));
    c = mix(c, vec3(light * 0.78, light * 0.52, light * 0.38), smoothstep(1.5, 2.1, uAt + turn * 0.3));
  }
  return c;
}

// True for a view that knows what is behind each window.
bool hasSorts() { return uLitSorts.x >= 0.0; }
// A window at night. Red of uMore says what is behind it (see tools/painted/city_windows.py): 1 is a home, 2 an office, 3 a big hall, 4 a light that is always on, 5 dark glass. Green is the moment when it goes
// on, so a window is one light. Blue holds the color of its lamp, from amber to white, and how bright it is.
vec3 litWindow(vec3 c, float light, vec4 more) {
  int sort = int(more.r * 255.0 + 0.5);
  if (!hasSorts()) return mix(c, vec3(1.0, 0.8, 0.44) * (0.7 + 0.5 * light), uLamp * step(more.g, uLitWindows));
  if (sort == 5) return c;
  int look = int(more.b * 255.0 + 0.5);
  float hue = float(look / 16) / 15.0, strong = float(look % 16) / 15.0;
  float on = sort == 1 ? step(more.g, uLitSorts.x) : sort == 2 ? step(more.g, uLitSorts.y) : sort == 3 ? uLitSorts.z : 1.0;
  vec3 lamp = hue < 0.5 ? mix(vec3(1.0, 0.66, 0.34), vec3(1.0, 0.82, 0.56), hue * 2.0) : mix(vec3(1.0, 0.82, 0.56), vec3(0.88, 0.97, 1.0), hue * 2.0 - 1.0);
  return mix(c, lamp * (0.16 + 0.92 * strong) * (0.72 + 0.7 * light), uLamp * on);
}

// Each street lamp lights what stands near it: its quay, its tree and the wall behind it. What is much nearer or farther away
// stays dark.
vec3 streetLight(vec3 c, vec3 day, vec2 u, float far) {
  if (uLamp <= 0.0) return c;
  float light = 0.0;
  for (int i = 0; i < ${STREET_LAMPS}; i++) {
    vec4 lamp = uStreetLamps[i];
    if (lamp.z < 0.5) break;
    vec2 off = (u - lamp.xy) / lamp.z;
    float near = max(0.0, 1.0 - dot(off, off));
    light += near * near * (1.0 - smoothstep(0.03, 0.08, abs(far - lamp.w)));
  }
  return c + (day * 0.85 + 0.03) * uStreetColor * min(1.0, light) * uLamp;
}

// The colors of a building at night: its lit windows, and its stone in the light from below. light: how light its painted color
// is.
vec3 lightsOf(vec3 c, vec3 day, float light, int kind, vec4 more) {
  if (kind == WINDOW) return litWindow(c, light, more);
  if (kind == BUILT && uFloodLight > 0.0) return mix(c, day * (more.g > 0.5 ? uFloodColor : uFloodSoft), 0.8 * more.g * uFloodLight * uLamp);
  return c;
}

// What the bare trees show of such a tower has no share of its own.
const float SHARE_BEHIND_TREES = 0.8;
bool isShiningSteel(int kind, float far, bool isBare) {
  return uSteelShine > 0.0 && (kind == BUILT || kind == LEAF && isBare) && abs(far - uSteelFar) < 0.004;
}
// The lamps stand inside: the inner bars are bright gold, the outer ones amber, and a dark bar stays darker than a light one. What
// gets little of the light, like a deck from below or the far side between the bars, is dark amber.
vec3 steelLight(vec3 c, float light, float share) {
  vec3 amber = uSteelColor * vec3(0.6, 0.42, 0.14), bright = uSteelColor * vec3(1.22, 1.3, 1.15);
  float near = smoothstep(0.3, 0.7, share);
  vec3 glow = mix(amber, bright, clamp(1.1 * share + 2.4 * light * near - 0.8, 0.0, 1.0)) * mix(0.45 + 0.8 * light, 1.0, near);
  return mix(c, glow, uSteelShine * min(1.0, 2.4 * share));
}

${water ?? ""}
// Two swings, of which each place has its own mix. Both have one speed all over the picture: with a speed for each place,
// neighbors would drift apart with the hours, and a leaf would fall into dust.
float swing(float slow, float fast, vec2 at) {
  float share = noise(at * 0.6 + 7.0);
  return mix(sin(uTime * slow + 9.0 * noise(at)), sin(uTime * fast + 9.0 * noise(at + 31.0)), share);
}
// How far the wind moves a plant here, in units, when it is as loose as a leaf at the end of a twig. Boughs are heavy: whole
// clumps swing slowly and lean away from a gust. Twigs follow faster, and leaves tremble on them.
vec2 windPush(vec2 u) {
  // The front of a gust is not straight, and it needs a moment to get into a crown.
  float gust = windAt(u.x - 30.0 + 60.0 * noise(vec2(u.x / 90.0, u.y / 34.0 + uTime * 0.08)));
  float bough = swing(1.5, 2.1, u / 52.0);
  float twig = swing(3.1, 4.3, u / 16.0 + 20.0);
  float leaf = swing(7.7, 10.6, u / 5.0 + 50.0);
  float across = uWindSide * 2.3 * gust * (0.62 + 0.38 * bough) + 0.5 * bough * (0.25 + 0.75 * gust) + 0.62 * twig * (0.16 + gust) + 0.42 * leaf * (0.05 + gust);
  float down = 0.34 * gust * bough + 0.3 * cos(uTime * 2.3 + 14.0 * noise(u / 13.0 + 8.0)) * (0.16 + gust) + 0.36 * leaf * (0.05 + gust);
  return vec2(across, down);
}
bool isPlant(int kind) { return kind == LEAF || kind == CROWN || kind == TWIG || kind == GRASS || kind == FLOWER || kind == NEEDLE; }
// A ship that is a part of the painting rides on the water: how far it has moved to the side and down, in units, how far it leans
// (units to the side for each unit up), and the row where it lies in the water. All 0: the view has none. The mask says what belongs to it,
// like the sway of a plant: 1 is the ship, and its ropes have less.
uniform vec4 uAfloat;
// How loose something is, from 0 to 1. The mask says it for what is close. Every other plant moves a bit too, the less the
// farther away it is.
float looseAt(ivec2 at) {
  vec4 mask = maskAt(at);
  int kind = int(mask.r * 255.0 + 0.5);
  if (isFluid(kind)) return 0.0;
  float own = texelFetch(uMore, at, 0).r;
  if (kind == WINDOW && hasSorts()) return 0.0;
  // The wind does not bend a ship.
  if (!isPlant(kind)) return uAfloat.w > 0.0 ? 0.0 : own;
  float least = kind == NEEDLE ? 0.34 : kind == GRASS ? 0.42 : kind == FLOWER ? 0.6 : 0.66;
  return max(own, least * clamp(0.95 / sqrt(awayOf(mask.g)), 0.1, 1.0));
}
float afloatAt(ivec2 at) {
  int kind = materialAt(at);
  return isFluid(kind) || isPlant(kind) ? 0.0 : texelFetch(uMore, at, 0).r;
}
// Where the pixel that shows here comes from, in pixels of the art: the wind moved it. Behind a leaf that moved away, the
// land behind it shows.
vec2 swayed(vec2 at, vec2 u) {
  if (uAfloat.w > 0.0) {
    vec2 ride = vec2(uAfloat.x + uAfloat.z * (uAfloat.w - u.y), uAfloat.y) * uScale;
    float share = max(afloatAt(onArt(ivec2(at))), afloatAt(onArt(ivec2(at - ride))));
    vec2 from = at - ride * share;
    // The water closes over the hull.
    if (share > 0.0) return isFluid(materialAt(onArt(ivec2(from)))) ? at : from;
  }
  // Bare twigs catch less of it.
  vec2 push = windPush(u) * uScale * (uHasLooseTwigs ? 1.0 - 0.45 * min(1.0, uFallen) : 1.0);
  float loose = max(looseAt(onArt(ivec2(at))), looseAt(onArt(ivec2(at - push * 0.6))));
  if (loose <= 0.0) return at;
  vec2 from = at - push * loose;
  return isFluid(materialAt(onArt(ivec2(from)))) ? at : from;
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
  float lane = noise(vec2(uWindSide * place.x * 1.1 - uTime * 0.9, place.y * 7.0 + 0.5 * sin(place.x * 2.0)));
  float grain = noise(vec2(uWindSide * place.x * 5.0 - uTime * 3.4, place.y * 23.0));
  float streak = smoothstep(0.55, 0.85, lane * 0.62 + grain * 0.38 + 0.16 * (gust - 0.4));
  return mix(day, vec3(1.0, 0.87, 0.64) * (0.35 + 0.65 * lightness(day) / 0.75), 0.75 * streak * uSandDrift);
}

void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), uSize.y - 1 - int(gl_FragCoord.y));
  vec2 u = inHeat((vec2(p) + 0.5) / uPixels);
  ivec2 at = onArt(ivec2(u * uScale));
  gl_FragDepth = maskAt(at).g;
  int still = materialAt(at);
  bool isGone = uHasBare && uFallen >= 1.0 && (still == LEAF || still == CROWN || still == TWIG);
  // The place in the art, also between 2 of its pixels: then a leaf moves softly, and not in jumps.
  vec2 from = u * uScale;
  bool isMoved = false;
  if (!isFluid(still) && (!isGone || uHasLooseTwigs)) {
    from = swayed(from, u);
    at = onArt(ivec2(from));
    isMoved = uFine;
  }
  vec4 mask = maskAt(at);
  vec4 more = texelFetch(uMore, at, 0);
  int kind = int(mask.r * 255.0 + 0.5);
  if (kind == CROWN) kind = uHasBare && uFallen > more.g ? SKY : LEAF;
  if (kind == TWIG) kind = uFallen > more.g ? LEAF : SKY;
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
#if IS_WATER
    discard;
#else
    // Clouds pass behind it.
    gl_FragDepth = city.a > 0.0 ? uCityPlace.w : 1.0;
    vec3 c = city.a > 0.0 ? city.rgb : skyAt(p, u);
    if (uFog > 0.0) c = mix(c, uMist, risenFog(u) * uSkyFog);
    color = vec4(c + (random(p) - 0.5) / 255.0, 1.0);
    return;
#endif
  }
  if (uTide > 0.0 && kind != SKY && !isFluid(kind) && awayOf(mask.g) > NEAREST_IN_WATER) {
    // The row of the high water at its foot. The inside of an arch (rock) lies a bit behind the face of the bridge.
    float line = uWaterLevel.x + uWaterLevel.y / awayOf(mask.g) * (kind == ROCK ? 1.1 : 1.0) * (1.0 - uTide);
    if (u.y > line) {
      kind = WATER;
      // Under 0: so many 255ths of a unit under that row.
      more.r = -(u.y - line) / 255.0;
    }
  }
#if IS_WATER
  if (!isFluid(kind)) discard;
#else
  if (isFluid(kind) && !uIsWaterStill) discard;
#endif
  // The mask has too few steps for a level floor: there it comes from the row.
  float far = kind == WATER ? depthOf(waterAway(u.y)) : kind == WETSAND || kind == COBBLES ? depthOf(floorAway(u.y)) : mask.g;
  vec2 onPainting = (vec2(at) + 0.5) / (vec2(640.0, 360.0) * uScale);
  float mean = lightness(textureLod(uPainting, onPainting, uFine ? 4.6 : 3.3).rgb);
  vec2 between = from / (vec2(640.0, 360.0) * uScale);
  if (likeAround < 1.0 || kind == GRASS && materialAt(onArt(ivec2(from))) == FLOWER) isMoved = false;
  vec3 day = (isMoved ? textureLod(uPainting, between, 0.0).rgb : texelFetch(uPainting, at, 0).rgb) * likeAround;
  // Leaves fall pixel by pixel: under them lies the painting of the bare forest, with its own autumn on the ground.
  bool isBare = uHasBare && uFallen > more.g && !isFluid(kind);
  if (isBare) {
    day = isMoved ? textureLod(uBare, between, 0.0).rgb : texelFetch(uBare, at, 0).rgb;
    mean = lightness(textureLod(uBare, onPainting, uFine ? 4.6 : 3.3).rgb);
  }
  vec3 c;
#if IS_WATER
    c = inShade(waterAt(p, u, day, more, mean), u);
    if (uHasCity && uCityMirror > 0.0 && kind == WATER && u.y > uCityPlace.y) {
      float down = u.y - uCityPlace.y;
      vec4 image = cityAt(vec2(u.x + (noise(vec2(u.x * 0.09, down * 1.4 - uTime * 0.8)) - 0.5) * down * 0.5, uCityPlace.y - down * 0.94));
      c = mix(c, image.rgb, image.a * uCityMirror * smoothstep(0.3, 0.62, noise(vec2(u.x * 0.2, down * 1.7 - uTime * 0.6)) + 0.2));
    }
#else
    if (!isBare) day = inSeason(day, kind, more.g, u, mask.g);
    if (isFluid(kind)) day = mix(day, vec3(0.72, 0.79, 0.86) * (0.7 + 0.5 * lightness(day)), 0.8 * uStillIce);
    if (kind == GRASS && uGrassWaves > 0.0) {
      // The wind lays the blades down, and their light sides run over the plain.
      vec2 place = floorPlace(u.x, awayOf(far));
      float gust = noise(vec2(uWindSide * place.x * 0.8 - uTime * 0.42, place.y * 0.35)) * 0.7 + noise(vec2(uWindSide * place.x * 2.6 - uTime * 1.1, place.y * 1.1)) * 0.3;
      // On a far slope they would only be stripes.
      float seen = 1.0 - smoothstep(6.0, 13.0, awayOf(far));
      day *= 1.0 + uGrassWaves * seen * (smoothstep(0.42, 0.78, gust) - 0.3) * windAt(u.x);
    }
    // Only over level ground: a dune rises out of the floor.
    if (kind == SAND && uSandDrift > 0.0 && abs(far - depthOf(floorAway(u.y))) < 0.02) day = sandOver(day, u, awayOf(far));
    // Of glass, blue holds its lamp, also while leaves hang before it.
    bool isGlass = hasSorts() && (kind == WINDOW || int(texelFetch(uMask, at, 0).r * 255.0 + 0.5) == LITLEAF);
    float face = isGlass || isFluid(kind) ? 0.0 : more.b * 2.0 - 1.0;
    float own = lightness(day);
    // The mask counts to 1.2. Single pixels turn a bit earlier or later than the ones around them.
    if (uSnowed > 0.0 && (!isFluid(kind) || kind == COBBLES) && uSnowed > mask.b * 1.2 + 0.07 * (random(at) - 0.5)) {
      day = snowColor(own, mean, face);
      mean = 0.74;
    }
    // Wet stone and wood are darker.
    if (uRain > 0.0 && kind != LEAF && kind != NEEDLE) day *= 1.0 - 0.16 * uRain;
    c = lightUp(day, mean, face, far);
    c = inShade(c, u);
    c = lampLight(c, day, u);
    c = beamLight(c, day, floorPlace(u.x, awayOf(far)));
    c = streetLight(c, day, u, far);
    c = lightsOf(c, day, own, kind, more);
    if (isShiningSteel(kind, far, isBare)) c = steelLight(c, own, kind == BUILT ? more.g : SHARE_BEHIND_TREES);
#endif
  // The snow and the ice take the color of the northern lights over them.
  if (uGreenShine > 0.0) c += vec3(0.015, 0.105, 0.055) * uGreenShine * smoothstep(0.1, 0.36, lightness(c)) * (0.6 + 0.4 * sin(u.x * 0.011 + uTime * 0.06));
  // Shadows of clouds wander over sea and land: as many as there are clouds, and none under a clear sky. When one goes before
  // the sun of the picture, all of the land gets duller.
  float open = uBeams * (1.0 - uLowSun) * (1.0 - uCover) * uCloudShade * smoothstep(0.02, 0.2, uCloudDrift.z);
  if (uIsSun && uBeams > 0.0) c *= 1.0 - vec3(0.2, 0.17, 0.11) * hiddenSun() * uBeams * (1.0 - uCover);
  if (open > 0.0) {
    vec2 place = (floorPlace(u.x, awayOf(far)) - uCloudDrift.xy) * vec2(0.55, 0.4);
    // Their edges change on the way, like the clouds.
    float most = mix(0.72, 0.44, uCloudDrift.z);
    float shade = smoothstep(most, most + 0.12, noise(place + vec2(0.0, uTime * 0.002)) * 0.72 + noise(place * 3.1 + vec2(5.0, uTime * 0.013)) * 0.28);
    c *= 1.0 - vec3(0.3, 0.26, 0.17) * shade * open * (1.0 - smoothstep(0.55, 0.8, far));
  }
  c = airOver(c, far, u);
  color = vec4(c + (random(p) - 0.5) / 255.0, 1.0);
}
`;
