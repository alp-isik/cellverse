// The colors of the Earth: the clean Earth of NASA with the snow of the month, the clouds of yesterday with their shadow, the shine
// of the sun on the sea, and the night with its cities. From near, sharp parts lie over the maps of the whole world, the clouds go and
// the land gets a bit more light. Directions are the ones of sphere.js.
import { NOISE } from "../shader-tools.js";
import { TILE_SHADER } from "./tile-store.js";

export const EARTH_VERTEX = `
out vec3 vPoint;
void main() {
  vPoint = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const EARTH_FRAGMENT = `
in vec3 vPoint;
out vec4 color;
// uSeasons: how much snow and ice lies in each month, 12 maps under each other.
uniform sampler2D uEarth, uLights, uSeasons, uPhoto, uTone;
// How much of the photo of the clouds shows.
uniform float uPhotoShare;
uniform vec3 uSun;
// 0.0 is the middle of January.
uniform float uMonth;
const float PI = 3.14159265;
// Nearer than this to the ground, the lights of a town lie along its streets.
const float TOWN_UP = 0.5;
${NOISE}
${TILE_SHADER}
float lightness(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
// The sea is what is blue in the clean Earth.
float seaIn(vec3 clean) { return smoothstep(0.35, 0.6, (clean.b - clean.r) / max(0.05, clean.b)); }

float snowIn(vec2 uv, float month) {
  const float ROWS = 360.0;
  float row = clamp(uv.y, 0.5 / ROWS, 1.0 - 0.5 / ROWS);
  return textureLod(uSeasons, vec2(uv.x, (month + row) / 12.0), 0.0).r;
}

// The snow and the ice that lie in this month, with a loose edge.
float snowAt(vec2 uv, vec3 n) {
  float month = mod(uMonth, 12.0);
  float lying = mix(snowIn(uv, floor(month)), snowIn(uv, mod(floor(month) + 1.0, 12.0)), fract(month));
  float loose = noise(n * 60.0) * 0.5 + noise(n * 165.0) * 0.3 + noise(n * 350.0) * 0.2;
  return smoothstep(0.1, 0.9, lying + 0.5 * (loose - 0.5)) * (0.85 + 0.3 * loose);
}

// The clean Earth through the air: its colors are quieter, the forests are olive, and brown in the winter of the north and the south.
// near: from 0 to 1 on the way down. There is less air there, so the colors are clearer and lighter.
vec3 groundAt(vec3 ground, float north, float near) {
  float green = max(0.0, ground.g - max(ground.r, ground.b));
  float winter = 0.5 + 0.5 * cos(uMonth / 6.0 * PI) * sign(north);
  winter *= smoothstep(0.55, 0.78, abs(north));
  ground += green * mix(vec3(0.55, -0.2, 0.1), vec3(1.5, -0.35, 0.4), winter) * (1.0 - 0.6 * near);
  ground = mix(vec3(lightness(ground)), ground, mix(mix(0.85, 0.6, winter), 1.0, near)) * 1.12;
  return ground + near * 0.45 * ground * max(vec3(0.0), 1.0 - ground);
}

// The photo of the day, and in a how much of it lies over the clean Earth: only what is white, so the clouds and the snow. The rest
// is calmer in the clean Earth, which has no lines between the strips of the satellite. Sand is bright too, but never white.
vec4 cloudsAt(vec2 uv, float up, float sea, vec2 stepX, vec2 stepY) {
  vec4 photo = textureGrad(uPhoto, uv, stepX, stepY);
  float white = min(photo.r, min(photo.g, photo.b));
  // The sun shines in the sea in grey strips, under the satellite and around the latitude where the sun is highest.
  float strips = sea * exp(-pow((up - uSun.y) / 0.36, 2.0));
  float cover = smoothstep(mix(0.2, 0.44, strips), mix(0.62, 0.84, strips), white);
  return vec4(mix(vec3(lightness(photo.rgb)), photo.rgb, 0.6), cover * photo.a * uPhotoShare);
}

// The light in the air along the line between day and night: warm, then rose, then the last blue.
vec3 twilightAt(float height) {
  vec3 at = (vec3(height) - vec3(0.05, -0.03, -0.11)) / vec3(0.07, 0.055, 0.09);
  vec3 band = exp(-at * at);
  return vec3(0.2, 0.115, 0.065) * band.x + vec3(0.115, 0.06, 0.075) * band.y + vec3(0.025, 0.05, 0.1) * band.z;
}

// The map of Sentinel-2 in the tone of the one of NASA, which lies under it, so no edge of a part shows. tone: the soft difference of
// both at this place, from tools/build-tone.py, which works out the land in the same way: change both together.
vec3 likeNasa(vec3 c, vec3 under, vec3 tone) {
  const mat3 LAND = mat3(0.525, 0.026, 0.122, -0.262, 0.206, -0.429, 0.302, 0.28, 1.066);
  const vec3 OPEN_SEA = vec3(0.03, 0.1, 0.18);
  float white = min(c.r, min(c.g, c.b));
  vec3 land = LAND * c + white * white * vec3(0.315, 0.347, 0.235) + vec3(0.083, 0.096, -0.044);
  // Its deserts are so bright that they would lose their detail.
  land = mix(c, land * mix(vec3(1.0), vec3(1.04, 0.95, 0.93), smoothstep(0.02, 0.1, c.r - c.b)), max(0.3, smoothstep(0.3, 0.6, c.r)));
  land = max(land * 0.3, land + tone);
  float sea = seaIn(under);
  vec3 water = mix(min(c, OPEN_SEA), mix(OPEN_SEA, under, 0.85), sea);
  // A dark forest is a bit blue too, but it has more red than a lake.
  float lake = smoothstep(0.02, 0.055, c.b - c.g) * smoothstep(0.55, 0.7, (c.b - c.r) / max(0.05, c.b));
  float wet = max(lake, smoothstep(-0.01, 0.05, c.b - c.g) * sea) * smoothstep(0.35, 0.2, c.g);
  vec3 all = mix(land, water, wet);
  // What is grey or white on the sea is a cloud or the shine of that day, cut off at the edge of a picture.
  float brightest = max(c.r, max(c.g, c.b));
  float grey = smoothstep(0.4, 0.2, (brightest - white) / max(0.05, brightest));
  // The deep sea of many days has patches, and an edge about 40 km from the coast. It is a bit more blue than red and green. An island
  // is not, however small, and a reef or a bank has far more green than red.
  float deep = smoothstep(0.0, 0.015, c.b - max(c.r, c.g)) * smoothstep(0.12, 0.085, c.g - c.r);
  return mix(all, water, max(grey, deep) * sea);
}

// A picture of the pile with so many pixels. pixel: how much of the picture lies under one pixel of the screen. Where the picture is
// larger than it can fill, it is soft and shows no squares: four soft samples make a smooth curve between its pixels.
vec4 readPart(highp sampler2DArray pile, float size, vec3 at, float pixel) {
  vec4 plain = textureLod(pile, at, 0.0);
  float soft = smoothstep(0.7, 0.4, pixel * size);
  if (soft == 0.0) {
    return plain;
  }
  vec2 spot = at.xy * size - 0.5;
  vec2 f = fract(spot);
  vec2 corner = spot - f;
  vec2 near = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f);
  vec2 low = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0 + near;
  vec2 high = 1.0 - low;
  vec2 a = (corner - 0.5 + near / low) / size;
  vec2 b = (corner + 1.5 + f * f * f / 6.0 / high) / size;
  vec4 upper = low.x * textureLod(pile, vec3(a, at.z), 0.0) + high.x * textureLod(pile, vec3(b.x, a.y, at.z), 0.0);
  vec4 lower = low.x * textureLod(pile, vec3(a.x, b.y, at.z), 0.0) + high.x * textureLod(pile, vec3(b, at.z), 0.0);
  return mix(plain, low.y * upper + high.y * lower, soft);
}

// The city lights at a place, as readPart gives them. Near the edge of a part its neighbor lies in another picture, and bright lights
// would end there in a line. So there each of the 16 pixels around the place is looked up by itself.
float readLamps(int level, vec4 at, vec2 inMap, float pixel) {
  float light = readPart(uLamps, LAMP_PIXELS, at.xyz, pixel).r;
  vec2 fromEdge = min(at.xy, 1.0 - at.xy) * LAMP_PIXELS;
  if (min(fromEdge.x, fromEdge.y) < 2.0 && pixel * LAMP_PIXELS < 0.7) {
    vec2 spot = inMap * LAMP_PIXELS - 0.5;
    ivec2 corner = ivec2(floor(spot));
    vec2 f = fract(spot);
    mat4 curve = mat4(1.0, 4.0, 1.0, 0.0, -3.0, 0.0, 3.0, 0.0, 3.0, -6.0, 3.0, 0.0, -1.0, 3.0, -3.0, 1.0) / 6.0;
    vec4 across = curve * vec4(1.0, f.x, f.x * f.x, f.x * f.x * f.x);
    vec4 down = curve * vec4(1.0, f.y, f.y * f.y, f.y * f.y * f.y);
    // The sum of the lights, and of how much each one counts.
    vec2 sum = vec2(0.0);
    for (int i = 0; i < 16; i++) {
      ivec2 there = corner + ivec2(i % 4, i / 4) - 1;
      ivec2 cell = ivec2(floor(vec2(there) / LAMP_PIXELS));
      vec2 part = lookUp(level, cell);
      float weight = part.y > 0.0 ? across[i % 4] * down[i / 4] : 0.0;
      float lamp = texelFetch(uLamps, ivec3(there - cell * int(LAMP_PIXELS), int(part.x)), 0).r;
      sum += weight * vec2(lamp, 1.0);
    }
    light = sum.x / max(0.001, sum.y);
  }
  return light;
}

// How much a place shines in the night, from 0 to 1: roofs and streets are lighter than what lies around them, and the parks and fields
// between them are not. here: the color of the place in this part.
float streetsAt(vec3 at, vec3 here) {
  float around = 0.0;
  for (int i = 0; i < 8; i++) {
    float turn = float(i) * PI / 4.0;
    vec2 spot = at.xy + vec2(cos(turn), sin(turn)) * (i % 2 == 0 ? 3.0 : 7.0) / TILE_PIXELS;
    around += lightness(textureLod(uGround, vec3(clamp(spot, 0.0, 1.0), at.z), 0.0).rgb) / 8.0;
  }
  float cloud = smoothstep(0.55, 0.8, min(here.r, min(here.g, here.b)));
  return mix(smoothstep(0.0, 0.4, lightness(here) / max(0.08, around) - 1.0), 0.08, cloud);
}

// Lays the sharp parts over the maps of the whole world, the finest on top. a: the lights of the cities. pixel: how much of the map
// from north to south lies under one pixel of the screen. isDark: a night from near, which
// needs the streets. streets: gets where the towns shine.
vec4 sharpen(vec4 map, vec2 uv, float mercator, vec2 pixel, float share, bool isDark, out float streets) {
  vec4 land = vec4(0.0);
  float landStreets = 0.0;
  float left = 1.0;
  for (int level = LAND_LEVELS - 1; level >= 0 && left > 0.01; level--) {
    vec4 at = findTile(level, uv, mercator);
    if (at.w > 0.0) {
      float inPart = pixel.x * LEVELS[level].y;
      vec4 part = vec4(readPart(uGround, TILE_PIXELS, at.xyz, inPart).rgb, readLamps(level, at, uv * LEVELS[level].xy, inPart));
      land += part * at.w * share * left;
      landStreets += isDark ? streetsAt(at.xyz, part.rgb) * at.w * share * left : 0.0;
      left *= 1.0 - at.w * share;
    }
  }
  map = land + map * left;
  streets = 0.0;
  vec3 tone = (textureLod(uTone, uv, 0.0).rgb - 0.5) / 1.5;
  vec3 deep = vec3(0.0);
  left = 1.0;
  for (int level = ALL_LEVELS - 1; level >= LAND_LEVELS && left > 0.01; level--) {
    vec4 at = findTile(level, uv, mercator);
    if (at.w > 0.0) {
      vec3 part = readPart(uGround, TILE_PIXELS, at.xyz, pixel.y * LEVELS[level].y).rgb;
      deep += likeNasa(part, map.rgb, tone) * at.w * share * left;
      streets += isDark ? streetsAt(at.xyz, part) * at.w * share * left : 0.0;
      left *= 1.0 - at.w * share;
    }
  }
  // Where the finest land is not there yet, the light lies more softly over the town.
  streets += max(0.05, landStreets) * left;
  return vec4(deep + map.rgb * left, map.a);
}

void main() {
  vec3 n = normalize(vPoint);
  vec3 toEye = normalize(cameraPosition - n);
  float facing = max(0.0, dot(n, toEye));
  float height = dot(n, uSun);
  // How far we are from the ground: 3.7 when the whole Earth shows.
  float up = length(cameraPosition) - 1.0;
  float near = smoothstep(1.2, 0.2, up);
  float thin = smoothstep(1.0, 2.1, up);
  vec2 uv = vec2(atan(n.x, n.z) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(n.y, -1.0, 1.0)) / PI);
  // At longitude 180 the map starts again: there the step to the next pixel is the short one. A bit sharper than smooth.
  vec2 stepX = dFdx(uv), stepY = dFdy(uv);
  stepX.x -= round(stepX.x);
  stepY.x -= round(stepY.x);
  stepX *= 0.7;
  stepY *= 0.7;

  float mercator = 0.5 - atanh(clamp(n.y, -0.9999, 0.9999)) / (2.0 * PI);
  // Toward the edge of the ball the parts would glitter.
  float flatness = smoothstep(0.08, 0.25, facing);
  vec4 map = vec4(textureGrad(uEarth, uv, stepX, stepY).rgb, textureGrad(uLights, uv, stepX, stepY).r);
  vec2 pixel = vec2(length(vec2(dFdx(uv.y), dFdy(uv.y))), length(vec2(dFdx(mercator), dFdy(mercator))));
  float streets;
  map = sharpen(map, uv, mercator, pixel, flatness, up < TOWN_UP && height < 0.03, streets);
  vec3 clean = map.rgb;
  float sea = seaIn(clean);
  vec3 ground = groundAt(clean, n.y, near);
  vec4 clouds = cloudsAt(uv, n.y, sea, stepX, stepY);
  // Where the photo shows, it has the real snow in it.
  float photoHere = textureGrad(uPhoto, uv, stepX, stepY).a * uPhotoShare;
  float snow = snowAt(uv, n) * (1.0 - photoHere);
  // Dark forests look out of the snow.
  float forest = (1.0 - smoothstep(0.1, 0.3, lightness(ground))) * (1.0 - sea);
  // From near the soft map of the snow would hide the sharp land.
  ground = mix(ground, vec3(0.8, 0.84, 0.88), min(1.0, snow) * (0.9 - mix(0.35, 0.8, near) * forest) * (1.0 - 0.5 * near));

  // The day fades softly into the night. A low sun gives a warm light.
  float day = smoothstep(-0.1, 0.16, height);
  vec3 sunColor = mix(vec3(1.04, 0.87, 0.76), vec3(1.0), smoothstep(0.0, 0.32, height));
  float power = 0.3 + 0.75 * sqrt(clamp(height + 0.04, 0.0, 1.0));
  // From near a low sun lights the land enough to see it well.
  power = mix(power, 1.0, 0.5 * near);
  vec3 lit = ground * power;
  // The sun on the water: around it the blue of the sea is lighter, and in the middle it glitters on the waves.
  float shine = max(0.0, dot(n, normalize(uSun + toEye)));
  float waves = noise(n * 70.0) * 0.4 + noise(n * 190.0) * 0.35 + noise(n * 520.0) * 0.25;
  float glitter = pow(shine, 220.0) * smoothstep(0.3, 0.75, waves);
  float water = sea * (1.0 - snow) * day * (1.0 - 0.8 * near);
  lit += (lit * 1.1 * pow(shine, 50.0) * (0.6 + 0.8 * waves) + vec3(1.0, 0.84, 0.6) * 0.42 * glitter) * water;
  // From near the clouds go, so the land shows.
  float cover = clouds.a * thin;
  // The clouds throw a soft shadow away from the sun, longer when it is low.
  vec3 east = normalize(vec3(n.z, 0.0, -n.x) + vec3(1e-5, 0.0, 0.0));
  vec2 toSun = vec2(dot(uSun, east) / (2.0 * max(0.1, length(n.xz))), -dot(uSun, cross(n, east)));
  float shade = cloudsAt(uv + toSun * 0.0011 / max(0.3, height), n.y, sea, stepX * 2.0, stepY * 2.0).a * thin;
  lit *= 1.0 - vec3(0.5, 0.45, 0.36) * shade * (1.0 - cover) * day;
  lit = mix(lit, clouds.rgb * (power + 0.02), cover) * sunColor;

  // The night: the land under the stars, blue and quiet. Snow is the lightest. Ice on the sea has no hard edge to the dark water.
  float glimmer = lightness(ground) * mix(1.0, 0.7, sea);
  vec3 night = vec3(0.1, 0.15, 0.24) * (0.05 + 0.75 * glimmer) + vec3(0.006, 0.011, 0.026);
  night = mix(night, vec3(0.075, 0.1, 0.15) * lightness(clouds.rgb), 0.7 * cover);
  // The cities, each with a soft glow. At the edge of the ball they would run together to a bright line.
  float lamps = 1.3 * map.a + 0.7 * textureGrad(uLights, uv, stepX * 6.0, stepY * 6.0).r;
  lamps *= smoothstep(0.03, -0.13, height) * (1.0 - 0.5 * cover) * smoothstep(0.02, 0.45, facing);
  // From near the land carries the night, in the light of a full moon.
  float moon = smoothstep(0.6, 0.12, up);
  float town = smoothstep(TOWN_UP, 0.18, up);
  vec3 pale = pow(max(vec3(0.0), mix(vec3(lightness(ground)), ground, 0.45)), vec3(0.8));
  vec3 moonlit = pale * vec3(0.2, 0.28, 0.43) * mix(1.0, 0.45, sea) * (0.7 + 0.5 * near) + vec3(0.006, 0.012, 0.03);
  night = mix(night, moonlit, moon);
  night += (vec3(1.0, 0.7, 0.4) * lamps + vec3(0.35, 0.4, 0.4) * lamps * lamps) * (1.0 - town);
  // The map of the lights has only 1 pixel for 2 km. So from near it only says how much light there is, with no edge, and the streets
  // and roofs of the fine land carry it. It is brighter in the middle of a city, and falls to a third on the way down.
  float around = textureLod(uLights, uv, 2.5).r;
  float glow = pow(map.a, 1.5) * mix(0.4, 1.4, smoothstep(0.0, 0.55, around));
  glow *= smoothstep(0.03, -0.13, height) * (1.0 - sea) * mix(0.35, 1.0, smoothstep(0.03, 0.35, up));
  float streetLight = glow * (0.14 + 4.5 * streets);
  // Moonlight between the lamps would mix with them to violet.
  night *= 1.0 - 0.6 * smoothstep(0.0, 1.0, map.a + around) * town;
  night += (vec3(1.0, 0.6, 0.25) * streetLight + vec3(0.3, 0.32, 0.2) * streetLight * streetLight) * town;

  vec3 c = mix(night, lit, day);
  c += twilightAt(height) * (0.3 + 0.3 * cover + 0.5 * pow(1.0 - facing, 2.0));

  // We look through more and more air toward the edge.
  float rim = pow(1.0 - facing, 2.4);
  vec3 air = mix(vec3(0.74, 0.58, 0.5), vec3(0.42, 0.62, 0.9), smoothstep(-0.02, 0.3, height));
  c = mix(c, air, (0.04 + 0.56 * rim) * day);
  c += vec3(0.05, 0.095, 0.21) * rim * (1.0 - day) * 0.8;
  color = vec4(unband(c), 1.0);
}`;
