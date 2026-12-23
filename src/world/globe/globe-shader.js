// The painted Earth, as a real ball on the graphics card: the sea with its depth and the shine of the sun, the land in the
// colors of its climate, mountains that catch the light, the snow and the ice of the month, clouds that drift, the night under
// the moon with its cities and northern lights, the air around it, and behind it the stars, the moon and the sun.
// Places are in units of the canvas of the page (640 x 360), directions as in sky-bodies.js.

import { TOOLS } from "../../painted/engine/shader-tools.js";
import { SPACE } from "../../painted/engine/space.js";
import { WIND_POINTS } from "../../painted/engine/wind.js";

// How many random numbers uGrain has in each direction.
export const GRAIN_SIZE = 64;

export const GLOBE = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
precision highp sampler3D;
out vec4 color;
uniform ivec2 uSize;
uniform float uPixels, uTime, uWind[${WIND_POINTS}];
uniform bool uFine;
// The colors at noon. The layers of uRelief: slope to the east, slope to the north, clouds, city lights. uSeasons: how
// much snow and ice lies in each month.
uniform sampler2D uEarth;
uniform sampler2DArray uRelief, uSeasons;
// Random numbers in a block that repeats.
uniform sampler3D uGrain;
// How much of the painting is there: it fades in when it has loaded.
uniform float uArt;
// The middle of the ball and its radius.
uniform vec3 uBall;
// The view: sine and cosine of the latitude in its middle, and its longitude in radians.
uniform vec3 uTurn;
uniform vec3 uSunWay, uMoonWay;
// How far the stars are turned, and the month: 0.0 is the middle of January.
uniform float uStarTurn, uMonth;
// The direction of the shown place.
uniform vec3 uPlace;
// 2 skies of clouds that take turns: how far each is turned around the Earth, and how much of the second one shows.
uniform vec3 uClouds;
// The direction of the magnetic pole in the north, and how strong the storm of this night is, from 0 to 1.
uniform vec4 uAurora;
${TOOLS}
${SPACE}
const float PI = 3.14159265;
// How wide the view is that the stars, the sun and the moon stand in: this many units for 45 degrees.
const float SKY = 330.0;
const vec3 SNOW = vec3(0.95, 0.975, 1.0), SNOW_SHADE = vec3(0.68, 0.79, 0.93);
// Soft noise from 0 to 1, read from a block of random numbers: a formula would double the time that the graphics card needs to
// get this program ready. On the ball, take the place in space (onBall): noise on the flat map turns into long strokes on the
// way to the poles.
float grainIn(vec3 at) {
  vec3 cell = floor(at), f = at - cell;
  return textureLod(uGrain, (cell + f * f * (3.0 - 2.0 * f) + 0.5) / ${GRAIN_SIZE}.0, 0.0).r;
}
float grain(vec2 at) { return grainIn(vec3(at, 0.0)); }
float lightness(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }

// ---- Behind the Earth

// From the view to the stars: the pole of the sky stands over the pole of the Earth.
vec3 toStars(vec3 way) {
  float up = way.y * uTurn.y + way.z * uTurn.x;
  float ahead = way.z * uTurn.y - way.y * uTurn.x;
  float turn = atan(way.x, ahead) + uTurn.z + uStarTurn;
  float flat_ = sqrt(max(0.0, 1.0 - up * up));
  return vec3(cos(turn) * flat_, sin(turn) * flat_, up);
}
// A body far behind the Earth, on the screen: its place in units from the middle, or far away when it is not behind it.
vec2 behind(vec3 way) { return way.z < -0.05 ? way.xy / -way.z * SKY : vec2(9999.0); }

vec3 moonOver(vec3 c, vec2 at) {
  const float RADIUS = 8.0;
  vec2 q = (at - behind(uMoonWay)) / RADIUS;
  float away = length(q);
  if (away > 4.0) return c;
  float edge = 1.0 / (RADIUS * uPixels);
  vec3 face = vec3(q, sqrt(max(0.0, 1.0 - away * away)));
  float light = smoothstep(-0.04, 0.22, dot(face, uSunWay));
  vec2 w = q + 0.22 * (vec2(grain(q * 4.0 + 3.0), grain(q * 4.0 + 31.0)) - 0.5);
  float seas = exp(-6.0 * dot(w - vec2(-0.34, 0.26), w - vec2(-0.34, 0.26))) + exp(-9.0 * dot(w - vec2(0.14, 0.4), w - vec2(0.14, 0.4))) + 0.9 * exp(-9.0 * dot(w - vec2(-0.3, -0.2), w - vec2(-0.3, -0.2))) + 0.8 * exp(-12.0 * dot(w - vec2(0.42, 0.08), w - vec2(0.42, 0.08)));
  vec3 ground = mix(vec3(0.95, 0.93, 0.87), vec3(0.6, 0.61, 0.64), smoothstep(0.42, 0.85, seas) * 0.8 + 0.16 * grain(q * 7.0 + 20.0));
  // Its dark side gets a bit of blue light from the Earth.
  vec3 moon = ground * mix(vec3(0.03, 0.04, 0.07), vec3(1.0), light);
  float full = 0.5 - 0.5 * dot(uSunWay, uMoonWay);
  c += vec3(0.5, 0.58, 0.8) * 0.11 * full * exp(-max(0.0, away - 1.0) * 1.7);
  return mix(c, moon, 1.0 - smoothstep(1.0 - edge, 1.0 + edge, away));
}

vec3 sunOver(vec3 c, vec2 at) {
  float away = length(at - behind(uSunWay));
  c += vec3(1.0, 0.86, 0.62) * (0.6 * exp(-away / 11.0) + 0.26 * exp(-away / 46.0) + 0.09 * exp(-away / 150.0));
  return mix(c, vec3(1.0, 0.98, 0.92), 1.0 - smoothstep(6.0, 9.4, away));
}

vec3 spaceAt(vec2 at) {
  vec3 way = toStars(normalize(vec3(at, -SKY)));
  vec3 c = vec3(0.012, 0.016, 0.042) + vec3(0.012, 0.014, 0.03) * grain(way.xy * 3.0 + way.z);
  c += milkyWayAt(way) * 0.5 + smallStarsAt(way, SKY * uPixels);
  return sunOver(moonOver(c, at), at);
}

// The thin air over the edge of the ball. The sun lights it from low down: then it is warm at the ground and blue above.
vec3 airAround(vec2 q, float r) {
  float sun = dot(normalize(q), uSunWay.xy);
  // With the sun behind the Earth, its light comes through the whole ring, most of all on the side of the sun.
  float behindEarth = smoothstep(0.6, 1.0, -uSunWay.z);
  float low = exp(-pow((sun + 0.02) / 0.2, 2.0)) * (1.0 - 0.6 * behindEarth);
  float day = max(smoothstep(-0.3, 0.4, sun), behindEarth * (0.22 + 0.3 * smoothstep(-0.3, 0.3, sun)));
  // The air has the same size on the screen when the view dives in, and it looks thicker where the sun is low.
  float high = max(0.0, (r - 1.0) * uBall.z) / max(1.0, uBall.z / 150.0) / (1.0 + 0.5 * low);
  vec3 tint = mix(vec3(0.2, 0.4, 0.85), vec3(0.56, 0.77, 0.98), exp(-high / 1.5));
  tint = mix(tint, vec3(1.0, 0.66, 0.42), 0.8 * low * exp(-high / 0.9));
  vec3 night = vec3(0.09, 0.17, 0.36) * 0.4 * exp(-high / 1.8);
  return night + tint * (0.5 * exp(-high / 1.5) + 0.17 * exp(-high / 6.0)) * day;
}

// ---- The Earth

// Clear steps of light with a broken edge between them, like in the painted views.
float inSteps(float value, float steps, ivec2 p) { return floor(value * steps + 0.5 + 0.5 * (dither(p) - 0.5)) / steps; }
vec3 inTones(vec3 c, float steps, ivec2 p) {
  float light = max(0.02, lightness(c));
  return c * max(0.5 / steps, inSteps(light, steps, p)) / light;
}

// A place of the map on the ball. Half a turn of the ball is 1.0 long, like the height of the map.
vec3 onBall(vec2 uv, float up) {
  float turn = uv.x * 2.0 * PI;
  return vec3(vec2(cos(turn), sin(turn)) * sqrt(1.0 - up * up), up) / PI;
}

vec3 mapUv(vec3 n) {
  float up = clamp(n.y * uTurn.y + n.z * uTurn.x, -1.0, 1.0);
  float longitude = atan(n.x, n.z * uTurn.y - n.y * uTurn.x) + uTurn.z;
  return vec3(longitude / (2.0 * PI) + 0.5, 0.5 - asin(up) / PI, up);
}

// The clouds of a place, from 0 to 1. The west winds carry them to the east, the trade winds of the tropics slowly to the
// west. In a day one sky goes and the next one comes. detail: how much its edge is broken up in clumps.
float cloudsAt(vec2 uv, float up, vec2 stepX, vec2 stepY, float detail) {
  float wind = mix(-0.012, 0.035, smoothstep(0.3, 0.65, abs(up)));
  vec2 one = uv - vec2(uClouds.x + wind * uClouds.z, 0.0), two = uv - vec2(uClouds.y + wind * (uClouds.z - 1.0), 0.0);
  vec2 amount = vec2(textureGrad(uRelief, vec3(one, 2.0), stepX, stepY).r, textureGrad(uRelief, vec3(two, 2.0), stepX, stepY).r);
  if (detail > 0.0) {
    vec3 oneOn = onBall(one, up), twoOn = onBall(two, up);
    vec2 clumps = vec2(grainIn(oneOn * 330.0) + 0.6 * grainIn(oneOn * 800.0), grainIn(twoOn * 330.0) + 0.6 * grainIn(twoOn * 800.0)) - 0.8;
    amount += detail * clumps * smoothstep(0.0, 0.12, amount);
  }
  return dot(amount, vec2(cos(uClouds.z * PI / 2.0), sin(uClouds.z * PI / 2.0)));
}

// The northern and southern lights: broken bands on an uneven ring around the magnetic pole. The ring stands still under the
// sun, wide and far from the pole at midnight, thin and near it at noon. In a storm it grows and gets bright.
vec3 auroraAt(vec3 n, float height) {
  float side = dot(n, uAurora.xyz);
  if (abs(side) < 0.75 || height > 0.0) return vec3(0.0);
  vec3 pole = uAurora.xyz * sign(side);
  vec3 midnight = normalize(pole * dot(uSunWay, pole) - uSunWay);
  vec3 around = cross(pole, midnight);
  vec2 at = vec2(dot(n, midnight), dot(n, around));
  float late = 0.5 + 0.5 * normalize(at).x;
  float storm = uAurora.w;
  float wave = 5.0 * (grain(at * 7.0 + uTime * 0.004) - 0.5) + 1.5 * (grain(at * 27.0 - uTime * 0.01) - 0.5);
  // How many degrees a place lies inside the ring.
  float inside = degrees(asin(abs(side))) - mix(77.0, mix(67.0, 59.0, storm), late) + wave;
  float wide = mix(1.2, 4.5, late) * (1.0 + 0.6 * storm);
  float glow = smoothstep(-2.2, 1.6, inside) * exp(-max(0.0, inside) / wide);
  float broken = smoothstep(0.38, 0.8, grain(at * 9.0 + 40.0 + uTime * 0.006));
  float second = smoothstep(0.45, 0.8, grain(at * 9.0 + 80.0 - uTime * 0.005));
  float rays = 0.55 + 0.9 * grain(vec2(atan(at.y, at.x) * 55.0, inside * 0.5 + uTime * 0.03));
  float bands = smoothstep(-1.8, 0.8, inside) * exp(-max(0.0, inside - 0.8) / 1.5) * broken + 0.6 * exp(-pow((inside - wide) / 0.9, 2.0)) * second;
  vec3 tint = mix(vec3(0.36, 0.7, 0.45), vec3(0.36, 0.33, 0.56), 0.75 * smoothstep(0.6, 5.0, inside));
  return tint * (glow * (0.12 + 0.2 * broken) + 0.4 * bands * rays) * (0.38 + 0.62 * storm) * (0.2 + 0.8 * late) * smoothstep(-0.06, -0.24, height);
}

// The light in the air along the line between day and night: warm, then rose, then the last blue.
vec3 twilightAt(float height) {
  vec3 at = (vec3(height) - vec3(0.05, -0.03, -0.11)) / vec3(0.07, 0.055, 0.09);
  vec3 band = exp(-at * at);
  return vec3(0.2, 0.115, 0.065) * band.x + vec3(0.115, 0.06, 0.075) * band.y + vec3(0.025, 0.05, 0.1) * band.z;
}

vec3 earthAt(vec2 q, vec2 u, ivec2 p) {
  vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
  vec3 place = mapUv(n);
  vec2 uv = place.xy;
  // At longitude 180 the map starts again: there the step to the next pixel is the short one.
  vec2 stepX = dFdx(uv), stepY = dFdy(uv);
  stepX.x -= round(stepX.x);
  stepY.x -= round(stepY.x);
  // A bit sharper than smooth: the clumps of the painting stay clumps.
  stepX *= 0.62;
  stepY *= 0.62;
  float flat_ = max(0.04, sqrt(1.0 - place.z * place.z));
  vec3 grid = onBall(uv, place.z);
  vec3 axis = vec3(0.0, uTurn.y, uTurn.x);
  vec3 east = normalize(cross(axis, n) + vec3(1e-5, 0.0, 0.0));
  vec3 north = cross(n, east);
  float height = dot(n, uSunWay);

  vec3 day = textureGrad(uEarth, uv, stepX, stepY).rgb;
  // Close to the ground the painting is bigger than its pixels: then loose strokes go on where it ends.
  float enlarged = uBall.z * uPixels * 2.0 * PI / 4096.0;
  float close = smoothstep(1.2, 4.0, enlarged);
  if (close > 0.0) day *= 1.0 + close * 0.3 * (grainIn(grid * 4096.0) * 0.6 + grainIn(grid * 10240.0) * 0.4 - 0.5);
  float blue = (min(day.g, day.b) - day.r) / max(0.05, max(day.g, day.b));
  float sea = smoothstep(0.2, 0.3, blue);
  // Seen from space the colors are quieter: olive forests, pale sand, and a dark sea with a hint of its shallows.
  float green = max(0.0, day.g - max(day.r, day.b));
  day += green * vec3(0.4, -0.12, 0.06);
  day = mix(vec3(lightness(day)), day, 0.74);
  day = mix(day, day * mix(vec3(0.66, 0.68, 0.76), vec3(0.56, 0.52, 0.56), smoothstep(0.3, 0.75, lightness(day))), sea);

  // The seasons: the green of the cold half gets brown, then snow lies on it, and ice on the sea.
  float winter = cos((uMonth - 0.4) / 12.0 * 2.0 * PI) * sign(place.z);
  float cool = smoothstep(0.52, 0.8, abs(place.z)) * (1.0 - sea);
  day = mix(day, vec3(1.25, 0.98, 0.62) * lightness(day) + vec3(0.02, 0.01, 0.0), 0.62 * cool * smoothstep(-0.1, 0.75, winter) * smoothstep(0.0, 0.12, day.g - day.r));
  float month = mod(uMonth, 12.0);
  float next = mod(floor(month) + 1.0, 12.0);
  float lying = mix(texture(uSeasons, vec3(uv, floor(month))).r, texture(uSeasons, vec3(uv, next)).r, smoothstep(0.0, 1.0, fract(month)));
  float loose = grainIn(grid * 190.0) * 0.5 + grainIn(grid * 520.0) * 0.3 + grainIn(grid * 1100.0) * 0.2;
  float white = smoothstep(0.47, 0.53, lying + 0.75 * (loose - 0.5));

  vec2 slope = (vec2(textureGrad(uRelief, vec3(uv, 0.0), stepX, stepY).r, textureGrad(uRelief, vec3(uv, 1.0), stepX, stepY).r) - 0.5) * 2.0;
  slope *= step(0.012, abs(slope));
  // The slopes that look to the sun are light, the others dark: most of all where the sun is low.
  vec3 ground = normalize(n - 0.85 * (east * slope.x + north * slope.y));
  float relief = inSteps(dot(ground, uSunWay) - height, 13.0, p);

  // Dark forests look out of the snow. The ice on the sea has cracks of dark water.
  float dark = 1.0 - smoothstep(0.16, 0.36, lightness(day));
  vec3 snow = mix(SNOW_SHADE, SNOW, clamp(0.72 + 0.9 * (loose - 0.5) + 1.4 * relief, 0.0, 1.0));
  float crack = smoothstep(0.04, 0.0, abs(grainIn(grid * 300.0 + 7.0) - 0.5)) * 0.5;
  day = mix(day, mix(snow, day, sea * crack), white * mix(1.0 - 0.42 * dark, 0.93, sea));
  float open = sea * (1.0 - white);
  day = inTones(day, 26.0, p);

  // The day fades softly into the night. A low sun gives a warm light.
  float dayLight = smoothstep(-0.1, 0.16, height);
  vec3 sunColor = mix(vec3(1.04, 0.87, 0.76), vec3(1.03, 1.01, 0.97), smoothstep(0.0, 0.32, height));
  float power = 0.3 + 0.8 * sqrt(clamp(height + 0.04, 0.0, 1.0));
  vec3 lit = day * sunColor * power * (1.0 + (1.9 - 0.8 * max(0.0, height)) * relief * (1.0 - open));

  // The clouds, their shadow on the ground, and the light on their side to the sun.
  vec2 toSun = vec2(dot(uSunWay, east) / (2.0 * PI * flat_), -dot(uSunWay, north) / PI) / max(0.3, height);
  // From near they get thin, so the land shows, and the view dives through them on its way down into a place.
  float above = 1.0 - 0.35 * smoothstep(0.7, 1.7, enlarged) - 0.55 * close;
  float puff = cloudsAt(uv, place.z, stepX, stepY, 0.11) * above;
  float shade = cloudsAt(uv + toSun * 0.009, place.z, stepX, stepY, 0.0) * above;
  // A cloud has a thin soft edge, a body and a thick heart.
  float cover = 0.3 * smoothstep(0.04, 0.16, puff) + 0.34 * smoothstep(0.13, 0.26, puff) + 0.3 * smoothstep(0.25, 0.4, puff);
  lit *= 1.0 - vec3(0.44, 0.38, 0.28) * smoothstep(0.12, 0.3, shade) * (1.0 - cover);

  // The sun on the water: a wide soft shine with a bright broken middle.
  vec3 between = normalize(uSunWay + vec3(0.0, 0.0, 1.0));
  float ripple = grain(vec2(uv.x * 1500.0 * flat_, uv.y * 1900.0)) - 0.5;
  float shine = max(0.0, dot(n, between));
  lit += vec3(1.0, 0.9, 0.7) * open * (0.38 * pow(shine, 260.0) * (1.0 + 1.1 * ripple) + 0.22 * pow(shine, 38.0) * (1.0 + 0.8 * ripple) + 0.07 * pow(shine, 7.0));

  float bright = inSteps(clamp(0.56 + 2.0 * (puff - shade) + 0.7 * (puff - 0.28), 0.0, 1.0), 9.0, p);
  vec3 cloudColor = mix(vec3(0.58, 0.67, 0.8), vec3(0.96, 0.965, 0.97), bright) * sunColor * (power + 0.06);
  lit = mix(lit, cloudColor, cover);

  // The night: the land under the moon and the stars, blue and quiet. Snow is the lightest, then clouds, sand and forests, and
  // the sea is nearly black, with the moon on it.
  float fullMoon = 0.5 - 0.5 * dot(uSunWay, uMoonWay);
  float moon = 0.62 + 0.75 * fullMoon * sqrt(max(0.0, dot(n, uMoonWay)));
  float slopes = dot(ground, uMoonWay) - dot(n, uMoonWay);
  float grey = lightness(day);
  float dim = mix(0.06 + 0.62 * grey, 0.03 + 0.36 * grey, open) * (1.0 + 2.4 * slopes * (1.0 - open));
  vec3 night = vec3(0.165, 0.27, 0.44) * inSteps(max(0.0, dim), 44.0, p) + vec3(0.006, 0.01, 0.028);
  night += vec3(0.2, 0.25, 0.36) * open * 0.3 * fullMoon * pow(max(0.0, dot(n, normalize(uMoonWay + vec3(0.0, 0.0, 1.0)))), 44.0) * (1.0 + 0.8 * ripple);
  night = mix(night, vec3(0.085, 0.12, 0.185) * (0.5 + 0.7 * bright), 0.75 * cover) * moon;
  // The cities. At the edge of the ball they would run together to a bright line.
  float lamps = textureGrad(uRelief, vec3(uv, 3.0), stepX, stepY).r * (0.72 + 0.56 * grainIn(grid * 1300.0));
  lamps = lamps / (0.75 + 0.5 * lamps) * smoothstep(0.03, -0.13, height) * (1.0 - 0.75 * cover) * smoothstep(0.02, 0.45, n.z);
  night += vec3(1.0, 0.66, 0.34) * lamps + vec3(0.45, 0.42, 0.32) * lamps * lamps * lamps;
  night += auroraAt(n, height);

  vec3 c = mix(night, lit, dayLight);
  c += twilightAt(height) * (0.55 + 0.5 * cover + 0.7 * pow(1.0 - n.z, 2.0));

  // We look through more and more air toward the edge.
  float rim = pow(1.0 - n.z, 2.4);
  vec3 air = mix(vec3(0.74, 0.58, 0.5), vec3(0.47, 0.67, 0.92), smoothstep(-0.02, 0.3, height));
  c = mix(c, air, (0.05 + 0.62 * rim) * dayLight);
  c += vec3(0.05, 0.095, 0.21) * rim * (1.0 - dayLight) * 0.8;

  // Until the painting is there: a calm blue ball.
  vec3 plain = mix(vec3(0.01, 0.02, 0.05), mix(vec3(0.07, 0.18, 0.34), air, 0.05 + 0.62 * rim), dayLight);
  return mix(plain, c, uArt);
}

// The shown place: a light point in a thin ring, with a bit of shade under them for the bright side of the Earth.
vec3 markOver(vec3 c, vec2 u) {
  if (uPlace.z <= 0.0) return c;
  float away = length(u - uBall.xy - vec2(uPlace.x, -uPlace.y) * uBall.z);
  float edge = 0.6 / uPixels;
  float line = 1.0 - smoothstep(0.3, 0.3 + 2.0 * edge, abs(away - 4.0));
  float point = 1.0 - smoothstep(1.5 - edge, 1.5 + edge, away);
  c *= 1.0 - 0.45 * exp(-pow(away / 5.0, 4.0));
  return mix(c, vec3(1.0, 0.965, 0.894), max(point, 0.85 * line));
}

void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), uSize.y - 1 - int(gl_FragCoord.y));
  vec2 u = (vec2(p) + 0.5) / uPixels;
  vec2 at = vec2(u.x - uBall.x, uBall.y - u.y);
  vec2 q = at / uBall.z;
  float r = length(q);
  float edge = 0.75 / (uBall.z * uPixels);
  float inside = 1.0 - smoothstep(1.0 - 2.0 * edge, 1.0, r);
  vec3 c = vec3(0.0);
  // The derivatives in earthAt need all pixels, so it always runs, on the edge for those outside.
  vec3 earth = earthAt(r > 0.9995 ? q / r * 0.9995 : q, u, p);
  if (inside < 1.0) {
    c = spaceAt(at);
    c += airAround(q, r) * (1.0 - 0.6 * lightness(c));
  }
  c = markOver(mix(c, earth, inside), u);
  color = vec4(c + (random(p) - 0.5) / 255.0, 1.0);
}`;
