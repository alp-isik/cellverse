// The painted Earth, as a real ball on the graphics card: the sea with its depth and the shine of the sun, the land in the
// colors of its climate, mountains that catch the light, the snow and the ice of the month, clouds, the lights of the
// cities, the air around it, and behind it the stars, the moon and the sun.
// Places are in units of the canvas of the page (640 x 360), directions as in sky-bodies.js.

import { TOOLS } from "../../painted/engine/shaders.js";
import { WIND_POINTS } from "../../painted/engine/wind.js";

export const GLOBE = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
out vec4 color;
uniform ivec2 uSize;
uniform float uPixels, uTime, uWind[${WIND_POINTS}];
uniform bool uFine;
// The colors at noon. The layers of uRelief: slope to the east, slope to the north, clouds, city lights. uSeasons: how
// much snow and ice lies in each month.
uniform sampler2D uEarth;
uniform sampler2DArray uRelief, uSeasons;
// How much of the painting is there: it fades in when it has loaded.
uniform float uArt;
// The middle of the ball and its radius.
uniform vec3 uBall;
// The view: sine and cosine of the latitude in its middle, and its longitude in radians.
uniform vec3 uTurn;
uniform vec3 uSunWay, uMoonWay;
// How far the stars are turned, and the month: 0.0 is the middle of January.
uniform float uStarTurn, uMonth;
// The shown place: a direction, and how strong its mark is.
uniform vec4 uPlace;
${TOOLS}
const float PI = 3.14159265;
// How wide the view is that the stars, the sun and the moon stand in: this many units for 45 degrees.
const float SKY = 330.0;
const vec3 SNOW = vec3(0.95, 0.975, 1.0), SNOW_SHADE = vec3(0.68, 0.79, 0.93);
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
float hash(ivec3 cell, int salt) { return random(ivec2(cell.x * 131 + cell.z * 71 + salt, cell.y * 97 - cell.z * 53 + salt * 7)); }

vec3 starsAt(vec3 way) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? 46.0 : 17.0;
    ivec3 cell = ivec3(floor(way * size));
    if (hash(cell, 3 + i) > (i == 0 ? 0.36 : 0.13)) continue;
    vec3 star = normalize((vec3(cell) + 0.2 + 0.6 * vec3(hash(cell, 11), hash(cell, 23), hash(cell, 37))) / size);
    float away = length(cross(way, star)) * SKY * uPixels;
    float bright = i == 0 ? 0.16 + 0.42 * pow(hash(cell, 51), 3.0) : 0.55 + 0.45 * hash(cell, 51);
    vec3 tint = mix(vec3(0.72, 0.83, 1.0), vec3(1.0, 0.86, 0.68), hash(cell, 71));
    light += tint * bright * (1.0 - smoothstep(0.35, i == 0 ? 0.95 : 1.25, away));
    if (i == 1) light += tint * bright * 0.16 * exp(-away / 2.6);
  }
  return light;
}

// The milky way: a band around the whole sky, with clouds of light and dark lanes.
vec3 milkyWayAt(vec3 way) {
  const vec3 POLE = vec3(-0.868, -0.198, 0.456), START = vec3(-0.055, -0.873, -0.484);
  float side = dot(way, POLE);
  float along = atan(dot(way, cross(POLE, START)), dot(way, START));
  vec2 at = vec2(along * 7.0, side * 9.0);
  float cloud = noise(at * 1.1 + 5.0) * 0.5 + noise(at * 2.9 + 40.0) * 0.3 + noise(at * 7.0) * 0.2;
  float core = exp(-along * along * 0.55);
  float band = exp(-pow(side / (0.13 + 0.07 * core), 2.0));
  float lane = 1.0 - 0.8 * exp(-pow((side + 0.02 - 0.05 * (noise(at * 0.8 + 90.0) - 0.5)) / 0.035, 2.0)) * smoothstep(0.3, 0.65, noise(at * 1.7 + 17.0));
  vec3 tint = mix(vec3(0.3, 0.38, 0.62), vec3(0.62, 0.5, 0.52), core);
  return tint * band * pow(cloud, 1.6) * lane * (0.34 + 0.5 * core);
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
  vec2 w = q + 0.22 * (vec2(noise(q * 4.0 + 3.0), noise(q * 4.0 + 31.0)) - 0.5);
  float seas = exp(-6.0 * dot(w - vec2(-0.34, 0.26), w - vec2(-0.34, 0.26))) + exp(-9.0 * dot(w - vec2(0.14, 0.4), w - vec2(0.14, 0.4))) + 0.9 * exp(-9.0 * dot(w - vec2(-0.3, -0.2), w - vec2(-0.3, -0.2))) + 0.8 * exp(-12.0 * dot(w - vec2(0.42, 0.08), w - vec2(0.42, 0.08)));
  vec3 ground = mix(vec3(0.95, 0.93, 0.87), vec3(0.6, 0.61, 0.64), smoothstep(0.42, 0.85, seas) * 0.8 + 0.16 * noise(q * 7.0 + 20.0));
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
  vec3 c = vec3(0.012, 0.016, 0.042) + vec3(0.012, 0.014, 0.03) * noise(way.xy * 3.0 + way.z);
  c += milkyWayAt(way) * 0.5 + starsAt(way);
  return sunOver(moonOver(c, at), at);
}

// The light of the sun at a place of the ball: 1 in the day, 0 in the night, with a soft line between them.
float dayAt(float height) { return smoothstep(-0.13, 0.24, height); }

// The thin air over the edge of the ball: blue, and warm where the sun comes up or goes down.
vec3 airAround(vec2 q, float r) {
  float high = max(0.0, (r - 1.0) * uBall.z);
  // The air has the same size on the screen when the view dives in.
  float scale = max(1.0, uBall.z / 150.0);
  float sun = dot(normalize(vec3(q, 0.0)), uSunWay);
  float day = smoothstep(-0.32, 0.42, sun);
  // Against the sun the whole ring glows.
  day = max(day, 0.75 * smoothstep(0.55, 1.0, -uSunWay.z) * (0.6 + 0.4 * smoothstep(-0.5, 0.5, sun)));
  vec3 blue = mix(vec3(0.2, 0.42, 0.95), vec3(0.45, 0.75, 1.0), exp(-high / (1.6 * scale)));
  float warm = exp(-pow((sun + 0.04) / 0.2, 2.0));
  vec3 tint = mix(blue, vec3(1.0, 0.52, 0.24), 0.75 * warm * exp(-high / (2.4 * scale)));
  return tint * (0.75 * exp(-high / (1.7 * scale)) + 0.2 * exp(-high / (6.5 * scale))) * day;
}

// ---- The Earth

// Clear steps of light with a broken edge between them, like in the painted views.
float inSteps(float value, float steps, ivec2 p) { return floor(value * steps + 0.5 + 0.5 * (dither(p) - 0.5)) / steps; }
vec3 inTones(vec3 c, float steps, ivec2 p) {
  float light = max(0.02, lightness(c));
  return c * max(0.5 / steps, inSteps(light, steps, p)) / light;
}

vec3 mapUv(vec3 n) {
  float up = clamp(n.y * uTurn.y + n.z * uTurn.x, -1.0, 1.0);
  float longitude = atan(n.x, n.z * uTurn.y - n.y * uTurn.x) + uTurn.z;
  return vec3(longitude / (2.0 * PI) + 0.5, 0.5 - asin(up) / PI, up);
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
  vec3 axis = vec3(0.0, uTurn.y, uTurn.x);
  vec3 east = normalize(cross(axis, n) + vec3(1e-5, 0.0, 0.0));
  vec3 north = cross(n, east);
  float height = dot(n, uSunWay);

  vec3 day = textureGrad(uEarth, uv, stepX, stepY).rgb;
  // Close to the ground the painting is bigger than its pixels: then loose strokes go on where it ends.
  float close = smoothstep(1.2, 4.0, uBall.z * uPixels * 2.0 * PI / 4096.0);
  if (close > 0.0) day *= 1.0 + close * 0.3 * (noise(uv * vec2(8192.0, 4096.0)) * 0.6 + noise(uv * vec2(20480.0, 10240.0)) * 0.4 - 0.5);
  float blue = (min(day.g, day.b) - day.r) / max(0.05, max(day.g, day.b));
  float sea = smoothstep(0.2, 0.3, blue);

  // The seasons: the green of the cold half gets brown, then snow lies on it, and ice on the sea.
  float winter = cos((uMonth - 0.4) / 12.0 * 2.0 * PI) * sign(place.z);
  float cool = smoothstep(0.52, 0.8, abs(place.z)) * (1.0 - sea);
  day = mix(day, vec3(1.25, 0.98, 0.62) * lightness(day) + vec3(0.02, 0.01, 0.0), 0.62 * cool * smoothstep(-0.1, 0.75, winter) * smoothstep(0.0, 0.12, day.g - day.r));
  float month = mod(uMonth, 12.0);
  float next = mod(floor(month) + 1.0, 12.0);
  float lying = mix(texture(uSeasons, vec3(uv, floor(month))).r, texture(uSeasons, vec3(uv, next)).r, smoothstep(0.0, 1.0, fract(month)));
  vec2 grid = vec2(uv.x * 2.0 * flat_, uv.y);
  float loose = noise(grid * 190.0) * 0.5 + noise(grid * 520.0) * 0.3 + noise(grid * 1100.0) * 0.2;
  float white = smoothstep(0.47, 0.53, lying + 0.75 * (loose - 0.5));

  vec2 slope = (vec2(textureGrad(uRelief, vec3(uv, 0.0), stepX, stepY).r, textureGrad(uRelief, vec3(uv, 1.0), stepX, stepY).r) - 0.5) * 2.0;
  slope *= step(0.012, abs(slope));
  // The slopes that look to the sun are light, the others dark: most of all where the sun is low.
  vec3 ground = normalize(n - 0.85 * (east * slope.x + north * slope.y));
  float relief = inSteps(dot(ground, uSunWay) - height, 13.0, p);

  // Dark forests look out of the snow. The ice on the sea has cracks of dark water.
  float dark = 1.0 - smoothstep(0.16, 0.36, lightness(day));
  vec3 snow = mix(SNOW_SHADE, SNOW, clamp(0.72 + 0.9 * (loose - 0.5) + 1.4 * relief, 0.0, 1.0));
  float crack = smoothstep(0.04, 0.0, abs(noise(grid * 300.0 + 7.0) - 0.5)) * 0.5;
  day = mix(day, mix(snow, day, sea * crack), white * mix(1.0 - 0.42 * dark, 0.93, sea));
  float open = sea * (1.0 - white);
  day = inTones(day, 26.0, p);

  float dayLight = dayAt(height);
  vec3 sunColor = mix(vec3(1.12, 0.72, 0.5), vec3(1.05, 1.02, 0.96), smoothstep(-0.04, 0.24, height));
  float power = 0.62 + 0.46 * max(0.0, height);
  vec3 lit = day * sunColor * power * (1.0 + (1.9 - 0.8 * max(0.0, height)) * relief * (1.0 - open));

  // The clouds, their shadow on the ground, and the light on their side to the sun.
  vec2 drift = vec2(uTime * 0.000035, 0.0);
  vec2 toSun = vec2(dot(uSunWay, east) / (2.0 * PI * flat_), -dot(uSunWay, north) / PI) / max(0.3, height);
  float cloud = textureGrad(uRelief, vec3(uv - drift, 2.0), stepX, stepY).r;
  float shade = textureGrad(uRelief, vec3(uv - drift + toSun * 0.011, 2.0), stepX, stepY).r;
  float behind_ = textureGrad(uRelief, vec3(uv - drift + toSun * 0.006, 2.0), stepX, stepY).r;
  // A cloud has a thin edge, a body and a thick heart, each with a clear border.
  float puff = cloud + 0.1 * (noise(grid * 700.0) - 0.5) * smoothstep(0.0, 0.1, cloud);
  float cover = 0.3 * smoothstep(0.075, 0.1, puff) + 0.34 * smoothstep(0.19, 0.22, puff) + 0.3 * smoothstep(0.34, 0.38, puff);
  lit *= 1.0 - vec3(0.5, 0.44, 0.34) * smoothstep(0.14, 0.3, shade) * (1.0 - cover);

  // The sun on the water: a wide soft shine with a bright broken middle.
  vec3 between = normalize(uSunWay + vec3(0.0, 0.0, 1.0));
  float ripple = noise(vec2(uv.x * 1500.0 * flat_, uv.y * 1900.0)) - 0.5;
  float shine = max(0.0, dot(n, between));
  lit += vec3(1.0, 0.9, 0.7) * open * (0.38 * pow(shine, 260.0) * (1.0 + 1.1 * ripple) + 0.22 * pow(shine, 38.0) * (1.0 + 0.8 * ripple) + 0.07 * pow(shine, 7.0));

  float bright = inSteps(clamp(0.72 + 2.2 * (cloud - behind_) + 0.35 * (puff - 0.4), 0.0, 1.0), 4.0, p);
  vec3 cloudColor = mix(vec3(0.6, 0.7, 0.88), vec3(1.0), bright) * sunColor * (0.7 + 0.4 * max(0.0, height));
  lit = mix(lit, cloudColor, cover);

  // The night: dark blue land under the moon, and the cities.
  float moon = 0.4 + 0.6 * max(0.0, dot(n, uMoonWay)) * (0.5 - 0.5 * dot(uSunWay, uMoonWay));
  vec3 night = (vec3(0.32, 0.52, 1.0) * lightness(day) * 0.27 + vec3(0.008, 0.018, 0.055)) * moon;
  night = mix(night, vec3(0.07, 0.09, 0.16) * moon, cover * 0.75);
  float lamps = textureGrad(uRelief, vec3(uv, 3.0), stepX, stepY).r * smoothstep(0.02, -0.14, height) * (1.0 - 0.7 * cover);
  night += vec3(1.0, 0.62, 0.26) * lamps * 1.15 + vec3(0.6, 0.6, 0.5) * pow(lamps, 2.4) * 1.3;

  // Northern and southern lights: 2 rings around the magnetic poles, on the dark side.
  float magnetic = abs(place.z * 0.987 + flat_ * 0.16 * cos((uv.x - 0.5) * 2.0 * PI + 1.269));
  float curtain = noise(vec2(uv.x * 34.0, uTime * 0.05)) * 0.6 + noise(vec2(uv.x * 150.0, uTime * 0.16)) * 0.4;
  float ring = magnetic - 0.921 - 0.012 * (curtain - 0.5);
  float glow = ring > 0.0 ? exp(-ring * 60.0) : exp(ring * 190.0);
  night += mix(vec3(0.16, 0.85, 0.45), vec3(0.45, 0.25, 0.8), smoothstep(0.0, 0.025, ring)) * glow * curtain * curtain * 0.8 * smoothstep(-0.1, -0.3, height);

  vec3 c = mix(night, lit, dayLight);
  // A warm rim runs along the line between day and night.
  c += vec3(0.5, 0.25, 0.1) * exp(-pow((height + 0.005) / 0.06, 2.0)) * (0.12 + 0.3 * lightness(day) + 0.3 * cover);

  // We look through more and more air toward the edge.
  float rim = pow(1.0 - n.z, 2.4);
  vec3 air = mix(vec3(0.95, 0.55, 0.32), vec3(0.4, 0.68, 1.0), smoothstep(-0.05, 0.3, height));
  c = mix(c, air, (0.05 + 0.72 * rim) * dayLight);
  c += vec3(0.05, 0.1, 0.26) * rim * (1.0 - dayLight) * 0.7;

  // Until the painting is there: a calm blue ball.
  vec3 plain = mix(vec3(0.01, 0.02, 0.05), mix(vec3(0.08, 0.25, 0.47), air, 0.05 + 0.72 * rim), dayLight);
  return mix(plain, c, uArt);
}

// The shown place: a red point with a white ring, and a wave that runs out of it.
vec3 markOver(vec3 c, vec2 u) {
  if (uPlace.w <= 0.0 || uPlace.z <= 0.0) return c;
  float away = length(u - uBall.xy - vec2(uPlace.x, -uPlace.y) * uBall.z);
  float edge = 0.6 / uPixels;
  float wave = fract(uTime / 2.6);
  float ring = (1.0 - smoothstep(0.0, 0.7, abs(away - 2.0 - 6.5 * wave))) * (1.0 - wave) * 0.75;
  c = mix(c, vec3(1.0), ring * uPlace.w);
  c = mix(c, vec3(0.05, 0.06, 0.12), (1.0 - smoothstep(3.1 - edge, 3.6 + edge, away)) * 0.6 * uPlace.w);
  c = mix(c, vec3(1.0), (1.0 - smoothstep(2.7 - edge, 2.7 + edge, away)) * uPlace.w);
  return mix(c, vec3(0.93, 0.2, 0.18), (1.0 - smoothstep(1.7 - edge, 1.7 + edge, away)) * uPlace.w);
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
