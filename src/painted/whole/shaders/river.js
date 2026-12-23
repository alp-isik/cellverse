// A wide river that runs through a city: lower than the street, with a tide, a strong stream and short waves that break the
// mirror. The stones beside it are the ones of the harbour (harbour.js). In the mask, a pixel of water says how far it is
// under the foot of the thing that mirrors in it, at low tide (red).

import { MIRROR_UNITS, WET_STONES } from "./harbour.js";

// The lights whose long streaks lie on the water.
const STREAKS = 14;

// The river without its last step, for a view with water of its own, like a lake that freezes.
export const RIVER_PARTS = `${WET_STONES}
// Of each light: its column, the row of the water under it, how wide it is and how bright.
uniform vec4 uStreaks[${STREAKS}];
uniform vec3 uStreakColor;
// How far the water has gone by now, in bottoms. The tide turns it around.
uniform float uStream;
// The row that what stands far behind turns over at.
uniform float uMirrorRow;
// How much of the mirror image the short waves of open water hide, from 0 to 1.
uniform float uChop;

Mirror riverAt(vec2 u, vec4 more) {
  float away = waterAway(u.y);
  // How far the thing is over this pixel that mirrors in it. A higher tide comes up at its foot.
  float under;
  if (more.r < 0.0) {
    under = -more.r * 255.0;
  } else {
    under = more.r * ${MIRROR_UNITS}.0;
    under = max(0.0, under - uTide * (u.y - under - uWaterLevel.x));
  }
  float gust = windAt(u.x), time = uTime * (1.0 - 0.35 * uCalm);
  vec2 place = vec2((u.x - 320.0) / uWaterLevel.y * away, away);
  // Short waves lie across the stream. They get smaller far away, in steps, so nothing flickers there.
  float scale = exp2(floor(log2(max(1.0, away / 2.0)) + 0.5));
  vec2 at = vec2((place.x - uStream) * 5.0, place.y * 9.0) * (1.0 + 0.8 * uCalm) / scale;
  float wave = noise(at + vec2(0.0, time * 0.22));
  float cross_ = noise(at * vec2(2.3, 2.1) + vec2(time * 0.31, -time * 0.27) + 9.0);
  float rows = noise(vec2((u.x - uStream * 90.0 / away) * 0.055 * (1.0 + 0.5 * uCalm), u.y * mix(1.9, 0.62 + 0.4 * uCalm, smoothstep(9.0, 2.0, away)) - time * 0.42));
  float ripple = wave * 0.34 + cross_ * 0.26 + rows * 0.4 - 0.5;
  // Slicks: smooth, light bands where the stream turns up from below.
  float slick = smoothstep(0.5, 0.72, noise(vec2((place.x - uStream) * 0.75, place.y * 0.62 + 0.4 * sin(place.x * 0.7))));
  float rough = (0.75 + 0.9 * gust) * (1.0 - 0.45 * slick) * (1.0 - 0.4 * uCalm);
  vec2 push = vec2(ripple * (5.0 + under * 0.3), (cross_ - 0.5) * (2.0 + under * 0.34)) * rough;
  vec3 c = lightUp(uShallow * (0.92 + 0.62 * ripple * rough + 0.05 * slick), 0.34, 0.0, depthOf(away));
  float grazing = mix(0.36, 0.74, smoothstep(1.4, 8.0, away));
  float shows = smoothstep(-0.26, 0.16, ripple + 0.1 * slick);
  float share = grazing * (0.32 + 0.68 * shows) * (1.0 - 0.4 * uRain) * (1.0 - uChop);
  return Mirror(c, share, under, waterAway(u.y - under), min(uMirrorRow, u.y - under), push, vec4(ripple, cross_, rough, gust));
}

// The light on the water, over the mirror.
vec3 lightOnRiver(vec3 c, vec2 u, Mirror it) {
  float ripple = it.waves.x, cross_ = it.waves.y, rough = it.waves.z, gust = it.waves.w;
  float away = waterAway(u.y);
  // The side of the waves that looks to the sky.
  c = mix(c, uBands[6], 0.3 * smoothstep(0.13, 0.24, ripple) * (0.3 + 0.7 * gust) * (1.0 - 0.5 * uNight));
  // The wet foot of a pier is dark.
  c *= 1.0 - 0.34 * smoothstep(3.0 / away + 0.6, 0.0, it.under);
  if (uLamp > 0.0) {
    float light = 0.0;
    for (int i = 0; i < ${STREAKS}; i++) {
      vec4 lamp = uStreaks[i];
      if (lamp.w <= 0.0) continue;
      float down = u.y - lamp.y;
      if (down < 0.0) continue;
      float half_ = lamp.z * (0.7 + down * 0.035);
      float side = (u.x - lamp.x + (ripple * 9.0 + (cross_ - 0.5) * 5.0) * rough) / half_;
      light += exp(-side * side * 1.5) * smoothstep(-0.12, 0.1, ripple) * exp(-down / 58.0) * smoothstep(0.0, 1.5, down) * lamp.w;
    }
    c += uStreakColor * min(1.2, light) * uLamp * (1.0 - 0.5 * uFog) * 1.25;
  }
  // The sun or the moon in the river: broken gold, wider toward us. None when it stands behind us (see getSkyPlace in scene.js).
  float path = smoothstep(-400.0, -330.0, uDisc.y) * exp(-pow((u.x - uDisc.x + ripple * 16.0) / (11.0 + 0.32 * (u.y - uWaterLevel.x)), 2.0));
  c = mix(c, uPathColor, path * smoothstep(0.02, 0.17, ripple) * (0.75 * uLowSun + 0.3 * uNight) * min(1.0, uPower * 1.3));
  if (uRain > 0.0) c = mix(c, uBands[5], step(1.0 - 0.016 * uRain, random(ivec2(u * mix(2.0, 1.0, floor(5.0 / away) / 5.0)) + ivec2(int(uTime * 9.0) * 17))) * 0.5);
  return c;
}

// Drops that hit the wet stones: a small ring that opens for a moment, and a light dot in its middle.
vec3 splashesAt(vec3 c, vec2 u) {
  if (uRain <= 0.0) return c;
  float away = floorAway(u.y);
  float size = 13.0 / away;
  vec2 at = vec2(u.x, u.y * 2.6) / size;
  ivec2 cell = ivec2(floor(at));
  float turn = uTime * 2.3 + random(cell) * 9.0;
  int number = int(floor(turn));
  if (random(cell + ivec2(number * 31, number * 17)) > 0.4 * uRain) return c;
  vec2 middle = vec2(cell) + 0.32 + 0.36 * vec2(random(cell + number), random(cell - number));
  float age = fract(turn), far = length(at - middle);
  float ring = (1.0 - smoothstep(0.03, 0.09, abs(far - 0.3 * age))) * (1.0 - age) * (1.0 - age);
  float dot_ = (1.0 - smoothstep(0.04, 0.1, far)) * step(age, 0.14);
  return mix(c, uBands[6], min(1.0, 0.5 * ring + 0.7 * dot_));
}
`;

export const RIVER = `${RIVER_PARTS}
vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  ivec2 at = onArt(ivec2(u * uScale));
  bool isStone = materialAt(at) == COBBLES;
  Mirror it;
  if (isStone) it = stonesAt(p, u, at, day, more, mean); else it = riverAt(u, more);
  vec3 seen = seenIn(it, p, u);
  if (!isStone) seen = mix(seen, uMist, 0.7 * uFog * uFogMirror);
  vec3 c = mix(it.color, seen, it.share);
  return isStone ? splashesAt(c + it.waves.rgb, u) : lightOnRiver(c, u, it);
}
`;
