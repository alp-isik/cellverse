// What the 3 programs of a whole painting share: the light of the hour on a painted color, and the air before it.
// Places are in units (u), from the top left. far goes from 0 (at our nose) to 1 (the horizon), see floor.js.

import { WIND_POINTS } from "../../engine/wind.js";
import { FOG_RISE, SKY_VALUES } from "../../engine/shader-sky.js";
import { TOOLS } from "../../engine/shader-tools.js";
import { FARTHEST, NEAREST } from "../floor.js";
import { MATERIAL } from "../kinds.js";

const NAMES = Object.entries(MATERIAL)
  .map(([name, number]) => `const int ${name.toUpperCase()} = ${number};`)
  .join("\n");

export const COMMON = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform ivec2 uSize;
// How many pixels make a unit, and the same as a whole number for the stars.
uniform float uPixels, uTime, uWind[${WIND_POINTS}];
uniform int uUnit;
uniform bool uFine;
// The row of the horizon, in units.
uniform float uLevel;

// The light of the hour, see getHour in engine/colors.js.
uniform vec3 uHaze, uTint, uSunColor, uMist;
uniform float uTintAmount, uMoon, uLamp;
${SKY_VALUES}
// Where the sun or the moon stands: -1 is far left, 1 far right.
uniform float uSide;
// Haze from this depth on, how much of it, how much of the land's own light stays at night, and how thick the mist is.
uniform vec4 uAir;
// How fast the fog hides what is farther away.
uniform float uMistAmount, uFog, uFogReach, uRain;
// How even the fog is, from 0 to 1. Its banks cut a high house in pieces, so in a city it takes each house as a whole, and more of its top.
uniform float uFogEven;
// The mist lies in long banks across the picture, for a view with high things in it. Else it lies flat on the floor.
uniform bool uHasBanks;
// Lamps: x, y, radius, power.
uniform vec4 uLamps[6];
// The beams of a lighthouse. On the floor: across, away, angle, power. In the air: from x, y to x, y, and the widths.
uniform vec4 uBeamFloor;
uniform vec4 uBeamLine[2];
uniform vec3 uBeamLook[2];

// Rays of sun through the leaves: where they come from (x, y), how strong they are, and how wide they fan out.
uniform vec4 uRays;

${NAMES}
${TOOLS}
${FOG_RISE}
const float BOTTOM = 360.0;
float lightness(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
float awayOf(float far) { return ${NEAREST} * exp(far * log(${(FARTHEST / NEAREST).toFixed(1)})); }
float depthOf(float away) { return clamp(log(away / ${NEAREST}) / log(${(FARTHEST / NEAREST).toFixed(1)}), 0.0, 1.0); }
// Water that lies deeper than the floor: the row of its horizon, and how many units under it the water is that lies 1 bottom
// away. By default it is as deep as the floor.
uniform vec2 uWaterLevel;
float waterAway(float row) { return min(${FARTHEST.toFixed(1)}, uWaterLevel.y / max(0.01, row - uWaterLevel.x)); }
float floorAway(float row) { return min(${FARTHEST.toFixed(1)}, (BOTTOM - uLevel) / max(0.01, row - uLevel)); }
// The place from above: across and away, in bottoms.
vec2 floorPlace(float x, float away) { return vec2((x - 320.0) / (BOTTOM - uLevel) * away, away); }

// A painted noon color in the light of now. mean: how light the painting is around it. face: how much it looks to the
// left (1) or to the right (-1).
vec3 lightUp(vec3 day, float mean, float face, float far) {
  float own = lightness(day);
  // The tint of the hour, mostly as a colored light, so light and shade stay.
  float tone = lightness(uTint);
  vec3 tint = mix(vec3(tone), uTint, 0.62);
  vec3 tinted = mix(tint, day * tint / max(0.12, tone), 0.72);
  vec3 now = mix(day, tinted, clamp(uTintAmount * 0.72, 0.0, 1.0));
  // The painter's sun stands at the upper left. When ours is on the other side, the other walls get the light.
  float toLight = -face * uSide;
  if (uLowSun > 0.0) {
    float lit = clamp((own / max(0.06, mean) - 0.72) * 1.5, 0.0, 1.0);
    float catchLight = clamp(0.5 + 0.75 * toLight, 0.0, 1.0);
    // What looks away from a low sun is cool and loses its light and shade.
    vec3 flat_ = mix(now, now * (mean / max(0.05, own)), 0.3 * uLowSun);
    vec3 cool = mix(now, flat_ * vec3(0.6, 0.57, 0.8), 0.8 * uLowSun);
    vec3 warm = now * mix(vec3(1.0), vec3(1.42, 1.02, 0.66), uLowSun) + vec3(0.1, 0.03, 0.0) * uLowSun * lit;
    now = mix(cool, mix(warm, uSunColor, 0.1 * uLowSun), (0.25 + 0.75 * lit) * catchLight * uBeams);
  }
  if (uCover > 0.0) {
    float light = lightness(now);
    now = mix(now, vec3(0.74, 0.81, 0.89) * light, uCover * 0.5);
    now = mix(now, now * (mean / max(0.05, own)), uCover * 0.16);
  }
  if (uNight > 0.0) {
    float light = lightness(now);
    vec3 blue = light * vec3(0.52, 0.78, 1.3) + vec3(0.008, 0.02, 0.055);
    now = mix(now, mix(now, blue, 0.7) * uAir.z, uNight);
    now += vec3(0.13, 0.17, 0.25) * uMoon * uNight * clamp(0.4 + toLight, 0.0, 1.0) * clamp(own / max(0.06, mean) - 0.8, 0.0, 1.0);
  }
  return now;
}

// Under clouds an open sea is as gray and nearly as dark as the sky over it, and so is its foam.
vec3 underClouds(vec3 now) {
  float sky = max(0.05, lightness(uBands[5]));
  float gray = uCover * (1.0 - uNight);
  return mix(now, uBands[5] * lightness(now) / sky, 0.55 * gray) * mix(1.0, clamp(1.35 * sky, 0.7, 1.0), gray);
}

// In a valley the shade of the mountains climbs up when the sun gets low, and the peaks stand in the light last.
// uShade: the row where the shade ends, and how dark it is.
uniform vec2 uShade;
vec3 inShade(vec3 now, vec2 u) {
  if (uShade.y <= 0.0) return now;
  float edge = uShade.x + 14.0 * (noise(vec2(u.x / 46.0, 3.0)) - 0.5);
  float light = lightness(now);
  vec3 cool = mix(now, vec3(light), 0.3) * vec3(0.6, 0.66, 0.86);
  return mix(now, cool, uShade.y * smoothstep(edge - 9.0, edge + 9.0, u.y));
}

// The color that the ground gets under a lamp of the list uLamps.
uniform vec3 uLampTint;
// Lamp light brings the day color back, in the color of the lamp.
vec3 lampLight(vec3 now, vec3 day, vec2 u) {
  if (uLamp <= 0.0) return now;
  float light = 0.0;
  for (int i = 0; i < 6; i++) {
    if (uLamps[i].w <= 0.0) continue;
    light += pow(max(0.0, 1.0 - length((u - uLamps[i].xy) * vec2(1.0, 1.25)) / uLamps[i].z), 1.6) * uLamps[i].w * (0.9 + 0.1 * noise(vec2(uTime * 2.6 + float(i) * 17.0, 3.0)) + 0.06 * noise(vec2(uTime * 9.0, float(i) * 5.0)));
  }
  vec3 warm = mix(day, vec3(lightness(day)), 0.4) * uLampTint + vec3(0.16, 0.08, 0.02);
  return mix(now, warm, min(1.0, light) * uLamp * 0.92);
}

// The beam of the lighthouse where it falls on the sea and on the walls.
vec3 beamLight(vec3 now, vec3 day, vec2 place) {
  if (uBeamFloor.w <= 0.0) return now;
  vec2 way = place - uBeamFloor.xy;
  float turn = atan(way.x, way.y) - uBeamFloor.z;
  // 2 beams, opposite each other.
  float off = abs(mod(turn + 1.5708, 3.14159) - 1.5708);
  // It goes out level from the lantern, high over its own rock. Only farther out some of it comes down, wide and soft.
  float reach = length(way);
  float light = exp(-off * off * 40.0) * exp(-reach * 0.16) * smoothstep(0.35, 2.4, reach);
  vec3 lit = mix(day, vec3(lightness(day)), 0.55) * vec3(1.05, 0.95, 0.72) + vec3(0.1, 0.09, 0.06);
  return now + lit * light * uBeamFloor.w * 0.5;
}

// Rays of light that fall into a forest, in the air before what is farther away than the trees in front.
vec3 raysOver(vec3 c, float far, vec2 u) {
  if (uRays.z <= 0.0) return c;
  vec2 from = u - uRays.xy;
  float turn = atan(from.x, from.y) * uRays.w;
  float open = noise(vec2(turn, uTime * 0.021)) * 0.68 + noise(vec2(turn * 2.7 + 9.0, uTime * 0.034)) * 0.32;
  // Each ray has a clear edge and a soft seam, like in a painting.
  float ray = 0.7 * smoothstep(0.52, 0.57, open) + 0.3 * smoothstep(0.4, 0.6, open);
  // Clouds of leaves open and close over the forest.
  ray *= 0.62 + 0.38 * noise(vec2(turn * 0.6, uTime * 0.13 + 30.0));
  float depth = smoothstep(0.24, 0.32, far);
  float fall = smoothstep(380.0, 90.0, u.y) * smoothstep(-30.0, 60.0, u.y + 30.0);
  // Dust drifts through the light.
  ivec2 cell = ivec2(floor(vec2(u.x + uTime * 1.6, u.y + uTime * 0.9 + 3.0 * sin(uTime * 0.3 + u.x * 0.05)) / 5.0));
  vec2 spot = vec2(u.x + uTime * 1.6, u.y + uTime * 0.9 + 3.0 * sin(uTime * 0.3 + u.x * 0.05)) / 5.0 - vec2(cell);
  float dust = random(cell) > 0.93 ? 1.0 - smoothstep(0.05, 0.13, length(spot - 0.2 - 0.6 * vec2(random(cell + 7), random(cell + 13)))) : 0.0;
  float light = ray * depth * fall * uRays.z;
  return c + uSunColor * vec3(1.0, 0.97, 0.8) * light * (0.34 + 0.3 * lightness(c)) + uSunColor * dust * ray * uRays.z * depth * 0.5;
}

// Warm wet air that climbs out of a far forest in slow clouds: how much of it, and from how far away on.
uniform vec2 uWisps;
vec3 wispsOver(vec3 c, float away, vec2 u) {
  if (uWisps.x <= 0.0) return c;
  // It drifts to the side and up, and pulls itself apart on the way.
  vec2 g = inGrain(u);
  vec2 at = vec2(downwind(g.x) / 62.0 - uTime * 0.006, g.y / 19.0 + uTime * 0.017);
  at += (vec2(noise(at * 2.1 + uTime * 0.011), noise(at * 2.1 + 30.0)) - 0.5) * 0.45;
  float cloud = noise(at) * 0.5 + noise(at * vec2(2.3, 2.9) + 5.0) * 0.26 + noise(at * vec2(5.1, 7.0) + 9.0) * 0.15 + noise(at * vec2(11.0, 15.0)) * 0.09;
  float thick = smoothstep(0.56 - 0.26 * uWisps.x, 0.95 - 0.2 * uWisps.x, cloud) * smoothstep(uWisps.y, uWisps.y * 1.7, away);
  // It fills the dark gaps first. The light crowns stand out of it.
  return mix(c, uMist, min(0.84, thick * (1.1 - 0.62 * smoothstep(0.2, 0.6, lightness(c)))));
}

float fogBank(vec2 at) {
  at += (vec2(noise(at * 1.7 + uTime * 0.02), noise(at * 1.7 + 20.0 - uTime * 0.017)) - 0.5) * 0.7;
  return noise(at + vec2(0.0, uTime * 0.006)) * 0.62 + noise(at * 2.9 + 7.0) * 0.38;
}

// The air before a thing: haze and fog grow with the distance, and mist lies low over the floor.
vec3 airOver(vec3 c, float far, vec2 u) {
  float away = awayOf(far);
  float distance_ = smoothstep(uAir.x, 1.0, far);
  c = mix(c, uHaze, distance_ * uAir.y * (0.12 + 0.5 * uLowSun + 0.45 * uNight + 0.5 * uCover));
  if (uMistAmount > 0.0) {
    // How high over the floor the thing is, in units of the lower edge.
    float height = max(0.0, uLevel + (BOTTOM - uLevel) / away - u.y) * away;
    vec2 place = floorPlace(u.x, away);
    float bank;
    if (uHasBanks) bank = noise(vec2(downwind(u.x) / 95.0 - uTime * 0.016, u.y / 15.0 + 0.004 * uTime)) * 0.6 + noise(vec2(downwind(u.x) / 34.0 - uTime * 0.031, u.y / 6.5)) * 0.4;
    else bank = noise(vec2(uWindSide * place.x * 1.6 - uTime * 0.012, place.y * 0.9 + 4.0)) * 0.55 + noise(vec2(uWindSide * place.x * 6.0 - uTime * 0.03, place.y * 2.6)) * 0.3 + noise(vec2(downwind(u.x) / 9.0 - uTime * 0.1, u.y / 5.0)) * 0.15;
    float thick = clamp(bank * 2.6 - 0.95, 0.0, 1.0) * exp(-height / uAir.w) * (1.0 - exp(-away * 0.5));
    c = mix(c, uMist, min(0.8, thick * uMistAmount * 0.8));
  }
  c = wispsOver(c, away, u);
  if (uFog > 0.0) {
    // It is not one grey sheet: thick and thin banks go by and pull themselves apart, near us big and fast, far away small and slow.
    float far_ = smoothstep(1.2, 5.0, away), bank = 0.0;
    if (far_ < 1.0) bank = (1.0 - far_) * fogBank(vec2(downwind(u.x) / 210.0 - uTime * 0.03, u.y / 74.0));
    if (far_ > 0.0) bank += far_ * fogBank(vec2(downwind(u.x) / 92.0 - uTime * 0.016, u.y / 27.0) + 40.0);
    bank = mix(bank, 0.5, uFogEven);
    float fog = risenFog(u), high = 1.0 + 0.5 * uFogEven * clamp(1.0 - u.y / uLevel, 0.0, 1.0);
    c = mix(c, uMist, min(0.97, fog * (1.0 - exp(-away * uFogReach * high * (0.35 + 1.35 * bank))) + fog * (0.02 + 0.14 * bank)));
  }
  return raysOver(c, far, u);
}
`;
