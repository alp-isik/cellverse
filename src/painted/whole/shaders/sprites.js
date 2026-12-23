// Draws everything that moves on top of the land, one small picture after the other, from far to near. Each one stands
// in the light of the hour, and hides behind what is nearer.

import { MODE, PUPPET } from "../kinds.js";
import { COMMON } from "./common.js";

const MODES = Object.entries(MODE)
  .map(([name, number]) => `const int IS_${name.toUpperCase()} = ${number};`)
  .join("\n");

// aBox: where it is in the sheet, in its pixels. aPlace: the middle of its foot, its width and height, in units.
// aLook: far, mode, alpha, and how much of it is there (0 to 1). aTurn: a turn around its foot, a lean to the
// side (in units at its top), a number for its mode, and its side. The number is the brightness of a glow, the snow on a
// thing, the palette of a figure (from -1 down), how brown a cloud of dust is, or how much of a
// thing the grass hides (the same plus 1: how much of it the water hides), or how far down the glass of a lit thing goes.
export const SPRITE_CORNERS = `${COMMON}
${MODES}
layout(location = 0) in vec4 aBox;
layout(location = 1) in vec4 aPlace;
layout(location = 2) in vec4 aLook;
layout(location = 3) in vec4 aTurn;
out vec2 vSheet, vIn, vAt;
flat out vec4 vLook, vTurn, vBox;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vIn = corner;
  float side = aTurn.w < 0.0 ? 1.0 - corner.x : corner.x;
  vSheet = aBox.xy + vec2(side, corner.y) * aBox.zw;
  vec2 from = vec2((corner.x - 0.5) * aPlace.z, (corner.y - 1.0) * aPlace.w);
  from.x += aTurn.y * (1.0 - corner.y);
  float s = sin(aTurn.x), c = cos(aTurn.x);
  vec2 at = aPlace.xy + vec2(from.x * c - from.y * s, from.x * s + from.y * c);
  vAt = at;
  vLook = aLook;
  vTurn = aTurn;
  vBox = aBox;
  gl_Position = vec4(at.x / 320.0 - 1.0, 1.0 - at.y / 180.0, aLook.x * 2.0 - 1.0, 1.0);
}`;

export const SPRITES = `${COMMON}
${MODES}
in vec2 vSheet, vIn, vAt;
flat in vec4 vLook, vTurn, vBox;
out vec4 color;
uniform sampler2D uSheet, uFigures, uPalettes, uMask, uPuppets;
// A mirror image shows only on the pixels of water, for big things that float beside a shore.
uniform bool uMirrorOnWater;
uniform float uScale;
// How big the sheet is in the pixels of the boxes. The first art has a smaller copy of it (see art.js).
uniform vec2 uSheetSize;
uniform vec3 uSkyTop;

// A figure holds numbers, and a row of the palettes has their colors. Gives the color of one number, or nothing.
vec4 figureColor(ivec2 place, int row) {
  if (vec2(place) != clamp(vec2(place), vBox.xy, vBox.xy + vBox.zw - 1.0)) return vec4(0.0);
  int value = int(texelFetch(uFigures, place, 0).r * 255.0 + 0.5);
  return value == 0 ? vec4(0.0) : vec4(texelFetch(uPalettes, ivec2(value, row), 0).rgb, 1.0);
}
// The 4 numbers around a place, mixed.
vec4 figureAt(vec2 at, int row) {
  ivec2 corner = ivec2(floor(at - 0.5));
  vec2 share = fract(at - 0.5);
  vec4 top = mix(figureColor(corner, row), figureColor(corner + ivec2(1, 0), row), share.x);
  vec4 bottom = mix(figureColor(corner + ivec2(0, 1), row), figureColor(corner + ivec2(1, 1), row), share.x);
  return mix(top, bottom, share.y);
}

// A piece of the painted sheet, or a puppet, that was put together in this frame.
vec4 pieceAt(vec2 at, vec2 right, vec2 down, bool isPuppet) {
  if (!isPuppet) return textureGrad(uSheet, at, right, down);
  vec4 own = textureGrad(uPuppets, at, right, down);
  return vec4(own.rgb / max(own.a, 0.001), own.a);
}

void main() {
  int mode = int(vLook.y + 0.5);
  bool isPuppet = mode >= ${PUPPET};
  if (isPuppet) mode -= ${PUPPET};
  bool isCloud = mode == IS_CLOUD || mode == IS_SMOKE;
  float alpha = vLook.z;
  vec2 u = vAt;
  if (mode == IS_LINE) {
    // The box holds a color.
    vec3 c = airOver(lightUp(vBox.rgb, 0.5, 0.0, vLook.x), vLook.x, u);
    color = vec4(c, 1.0) * alpha;
    return;
  }
  if (mode == IS_GLOW) {
    float away = length((vIn - 0.5) * 2.0);
    float light = pow(max(0.0, 1.0 - away), 2.2) + 1.6 * pow(max(0.0, 1.0 - away * 3.0), 2.0) * vTurn.z;
    color = vec4(vBox.rgb * light * alpha, 0.0);
    return;
  }
  if (mode == IS_MIRROR && uMirrorOnWater && int(texelFetch(uMask, ivec2(vAt * uScale), 0).r * 255.0 + 0.5) != WATER) discard;
  vec4 own = vec4(0.0);
  // The sheet has its colors in several sizes: how much of it lies under one pixel says which one fits.
  vec2 size = isPuppet ? vec2(textureSize(uPuppets, 0)) : uSheetSize;
  vec2 right = dFdx(vSheet) / size, down = dFdy(vSheet) / size;
  if (vTurn.z < 0.0) {
    vec2 at = vSheet;
    if (mode == IS_MIRROR) at.x += sin(vAt.y * 1.1 + uTime * 1.6) * (1.0 - vIn.y) * 5.0;
    vec4 figure = figureAt(at, int(0.5 - vTurn.z) - 1);
    if (figure.a < 0.4) discard;
    own = vec4(figure.rgb / figure.a, uFine ? smoothstep(0.4, 0.6, figure.a) : 1.0);
  } else {
    // A mirror in water is broken in rows that move by themselves.
    vec2 at = vSheet;
    if (mode == IS_MIRROR) at.x += sin(vAt.y * 1.1 + uTime * 1.6) * vIn.y * 1.6 * float(uFine ? 2 : 1);
    // A cloud is never the same for long: it swells and frays while it goes. A puff of smoke does it faster.
    if (isCloud) {
      float quick = mode == IS_SMOKE ? 16.0 : 1.0;
      // The turn of a puff is its own: so no 2 of them have the same shape.
      vec2 q = vSheet / 46.0 + vTurn.x * 40.0;
      vec2 swell = vec2(noise(q + vec2(uTime * 0.021 * quick, 3.0)), noise(q + vec2(17.0, uTime * 0.019 * quick))) - 0.5;
      vec2 fray = vec2(noise(q * 3.7 + uTime * 0.05 * quick), noise(q * 3.7 + 31.0 - uTime * 0.046 * quick)) - 0.5;
      // Nothing is pushed over the edge of its box, or it would be cut off there.
      vec2 room = min(vIn, 1.0 - vIn) * abs(vBox.zw);
      at += (swell * 16.0 + fray * 6.0) * smoothstep(vec2(0.0), vec2(20.0), room) * smoothstep(0.0, 20.0, min(room.x, room.y));
    }
    if (mode == IS_FLOW) at += (vec2(noise(vSheet / 13.0 + vec2(uTime * 1.3, -uTime * 2.1)), noise(vSheet / 13.0 + vec2(40.0 + uTime * 1.1, uTime * 2.4))) - 0.5) * 7.0 * smoothstep(0.0, 0.2, 1.0 - vIn.y);
    if (mode == IS_SWAY) {
      // The trunk only leans. Each leaf goes its own way, and a gust runs through the crown.
      float high = smoothstep(0.3, 0.95, 1.0 - vIn.y);
      float push = 0.35 + windAt(vAt.x);
      at.x += high * (5.0 * (noise(vec2(vSheet.y / 24.0 + uTime * 1.3, uTime * 0.7 + vBox.x)) - 0.5) + 6.0 * (noise(vSheet / 30.0 + vec2(-uTime * 1.5, 5.0)) - 0.5)) * push;
      at.y += high * 6.0 * (noise(vSheet / 34.0 + vec2(uTime * 1.2, 11.0)) - 0.5) * push;
    }
    at = clamp(at, vBox.xy + 0.5, vBox.xy + abs(vBox.zw) - 0.5);
    // Smoke and spray have no clear edge: a smaller copy of the painting is soft.
    if (mode == IS_SMOKE) right *= 3.0, down *= 3.0;
    own = pieceAt(at / size, right, down, isPuppet);
    if (!isCloud) {
      own.a = uFine ? smoothstep(0.35, 0.65, own.a) : step(0.5, own.a);
    }
    if (own.a < 0.02) discard;
    if (mode == IS_WADE) {
      // Blades of grass, each one as high as it likes, stand before the feet. Water has a level line that moves a bit.
      float blades = 0.35 + 1.1 * noise(vec2(vAt.x * 1.7, 3.0)), waves = 0.94 + 0.12 * noise(vec2(vAt.x * 0.6, uTime * 1.5));
      if (vIn.y > 1.0 - (vTurn.z > 1.0 ? (vTurn.z - 1.0) * waves : vTurn.z * blades)) discard;
    }
    // Snow lies on what has nothing over it, and on the light tops.
    if (mode == IS_PLAIN && vTurn.z > 0.0) {
      float over = pieceAt((at - vec2(0.0, 3.0)) / size, right, down, isPuppet).a;
      float late = 0.1 + 0.55 * noise(vSheet / 7.0) + (over < 0.5 ? 0.0 : 1.1 - lightness(own.rgb));
      if (late < vTurn.z) own.rgb = mix(vec3(0.74, 0.82, 0.93), vec3(0.98, 0.99, 1.0), 0.4 + 0.6 * lightness(own.rgb));
    }
  }
  if (vLook.w < 1.0 && 0.55 * noise(vSheet / 9.0) + 0.45 * random(ivec2(vSheet)) > vLook.w) discard;
  if (mode == IS_SHADOW) {
    color = vec4(0.05, 0.07, 0.13, 1.0) * own.a * alpha;
    return;
  }
  if (isCloud) {
    // At noon a cloud is lit from above, at sunset from below: its lower edge is gold, and its body violet.
    float light = lightness(own.rgb);
    vec3 c = light < 0.86 ? mix(uCloudDark, uCloudMiddle, smoothstep(0.6, 0.86, light)) : mix(uCloudMiddle, uCloudLight, smoothstep(0.86, 0.98, light));
    float low = smoothstep(0.35, 1.0, vIn.y);
    c = mix(c, mix(uSkyTop, vec3(1.0, 0.72, 0.5), low), uLowSun * (0.28 + 0.5 * low) * (1.0 - uNight));
    // Rain clouds are heavy and dark, and a covered sky has no clear edges.
    c = mix(c, mix(uBands[3], uBands[6], 0.5) * mix(0.72, 1.02, smoothstep(0.6, 1.0, light)), 0.86 * uCover);
    alpha *= 1.0 - 0.45 * uCover;
    c = mix(c, c * 0.8, uNight);
    // Dust has the color of the ground.
    c = mix(c, lightness(c) * vec3(1.1, 0.88, 0.62), vTurn.z);
    // In a covered sky a single cloud melts into the deck. Smoke, dust and mist are nearer, and stay.
    if (vLook.x > 0.98) alpha *= 1.0 - 0.94 * smoothstep(0.1, 0.75, uDeck.x);
    color = vec4(mix(c, uMist, uFog * 0.7), 1.0) * own.a * alpha;
    return;
  }
  vec3 c = lightUp(own.rgb, 0.42, 0.0, vLook.x);
  // A wave is a mirror of the evening sky, like the sea around it.
  if (mode == IS_FLOW) c = mix(underClouds(c), c * vec3(0.66, 0.5, 0.62) + uBands[5] * (0.1 + 0.24 * lightness(own.rgb)), 0.78 * uLowSun * (1.0 - 0.8 * uCover));
  c = inShade(c, u);
  c = lampLight(c, own.rgb, u);
  c = beamLight(c, own.rgb, floorPlace(u.x, awayOf(vLook.x)));
  if (mode == IS_LIT && uLamp > 0.0) {
    // Glass is dark blue. The blue paint of a hull lies lower.
    float glass = smoothstep(0.07, 0.13, own.b - own.r) * smoothstep(0.62, 0.42, lightness(own.rgb)) * step(vIn.y, vTurn.z);
    c = mix(c, vec3(1.0, 0.8, 0.46) * (0.66 + 1.1 * lightness(own.rgb)), 0.92 * glass * uLamp);
  }
  c = airOver(c, vLook.x, u);
  if (mode == IS_MIRROR) alpha *= 1.0 - 0.75 * (1.0 - vIn.y);
  color = vec4(c, 1.0) * own.a * alpha;
}
`;
