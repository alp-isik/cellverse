// The stars and the milky way where they really stand, for the sky of every painted view: the map of the bright stars on the
// graphics card, the values of a frame, and the shader code.

import { makeTexture } from "./graphics.js";
import { WIDTH } from "./grid.js";
import { SPACE } from "./space.js";
import { STAR_MAP, makeStarMap } from "./stars.js";

// It comes after the slots of all other textures, see cloud-maker.js.
const SLOT = 18;
// How wide our eyes are open: so many units for one radian at the horizon.
export const LENS = 181;

const RADIANS = Math.PI / 180;

// Sends the map of the stars. Gives its slot, for uStars.
export function sendStars(gl) {
  const { width, height } = STAR_MAP;
  makeTexture(gl, SLOT, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, makeStarMap());
  return SLOT;
}

// A picture of a real place shows as many degrees as its compass says. The others see as wide as LENS, and wider where only
// a strip of sky is in the picture, or no star would be in it.
export function getStarLens({ compass, skyStretch = 1 }) {
  if (compass !== undefined) {
    return WIDTH / 4 / Math.tan((compass.wide / 4) * RADIANS);
  }
  return LENS / Math.sqrt(skyStretch);
}

// The values of a frame for the code below. place: { latitude }. starTurn: how far the stars have turned, in radians. row:
// where the sky ends, in units. pixels: how many make a unit.
export function getStarValues({ place, starTurn }, view, { row, pixels }) {
  const latitude = place.latitude * RADIANS;
  // The same way as the sun, see getPlaceInPicture in world/sky/sun.js.
  const way = view.compass?.middle ?? (place.latitude < 0 ? 0 : 180);
  const lens = getStarLens(view);
  return {
    uStand: [Math.sin(latitude), Math.cos(latitude), way * RADIANS, starTurn],
    uEye: [row, lens, lens * pixels],
  };
}

export const STAR_SKY = `${SPACE}
uniform highp sampler2D uStars;
// Where we stand and look: sine and cosine of the latitude, our way on the compass and how far the stars have turned (both
// in radians).
uniform vec4 uStand;
// The row of the horizon, and how many units and how many pixels one radian has.
uniform vec3 uEye;

// The direction to the stars behind a place of the picture, for where we stand and the hour.
vec3 toStars(vec2 u) {
  // A lens that keeps every shape (stereographic), so the figures of the stars are right and each star is round.
  vec2 at = vec2(u.x - 320.0, uEye.x - u.y) / (2.0 * uEye.y);
  float r = dot(at, at);
  float ahead = (1.0 - r) / (1.0 + r), right = 2.0 * at.x / (1.0 + r), up = 2.0 * at.y / (1.0 + r);
  float south = right * sin(uStand.z) - ahead * cos(uStand.z), west = -ahead * sin(uStand.z) - right * cos(uStand.z);
  float over = up * uStand.x - south * uStand.y;
  float around = uStand.w - atan(west, up * uStand.y + south * uStand.x);
  float flat_ = sqrt(max(0.0, 1.0 - over * over));
  return vec3(cos(around) * flat_, sin(around) * flat_, over);
}

const float RADIAN = 0.01745329;
// The bright stars from their map: the ones in the degree of this pixel and in the ones around it.
vec3 brightStarsAt(vec3 way, float size, float calm) {
  float around = atan(way.y, way.x) / RADIAN;
  float over = asin(clamp(way.z, -1.0, 1.0)) / RADIAN;
  ivec2 here = ivec2(int(floor(around + 360.0)) % 360, int(floor(over + 90.0)));
  vec3 light = vec3(0.0);
  int reach = abs(over) > 60.0 ? 3 : 1;
  for (int y = -1; y <= 1; y++) for (int x = -reach; x <= reach; x++) {
    ivec2 cell = ivec2((here.x + x + 360) % 360, here.y + y);
    if (cell.y < 0 || cell.y > 179) continue;
    vec4 star = texelFetch(uStars, cell, 0);
    if (star.b <= 0.0) continue;
    float a = (float(cell.x) + star.r) * RADIAN, o = (float(cell.y) + star.g - 90.0) * RADIAN;
    float away = length(cross(way, vec3(cos(a) * cos(o), sin(a) * cos(o), sin(o)))) * size;
    // Stars low in the sky flicker, because more air lies before them.
    float flicker = 1.0 - (1.0 - calm) * 0.6 * noise(vec2(uTime * 7.0 + a * 90.0, o * 40.0));
    float power = star.b * star.b * 3.4 * flicker;
    vec3 tint = mix(vec3(0.76, 0.87, 1.0), vec3(1.0, 0.74, 0.48), star.a);
    float radius = 0.65 + 1.45 * star.b;
    light += tint * power * (1.0 - smoothstep(radius * 0.5, radius + 0.35, away));
    light += tint * power * 0.16 * exp(-away / (0.8 + 2.2 * star.b));
  }
  return light;
}

// All of them at a place of the picture. clear: how much of the light of a bright star comes through. dark: the same for the
// small stars and the milky way, which the moon and a town hide first. sky: the row where the sky begins to be open.
vec3 starsAt(vec2 u, float clear, float dark, float high) {
  vec3 way = toStars(u);
  vec2 out_ = vec2(u.x - 320.0, uEye.x - u.y) / (2.0 * uEye.y);
  float size = uEye.z * (1.0 + dot(out_, out_));
  // The air near the horizon takes light away.
  float air = smoothstep(0.0, 0.26, high);
  vec3 light = brightStarsAt(way, size, smoothstep(0.0, 0.5, high)) * clear * (0.25 + 0.75 * air);
  if (dark > 0.0) light += (milkyWayAt(way) * 0.62 + smallStarsAt(way, size) * 0.85) * dark * air;
  return light;
}

// A shooting star, at uneven times: about 8 in an hour.
vec3 shootingStarAt(vec2 u) {
  float turn = floor(uTime / 45.0);
  float age = (uTime - turn * 45.0 - 40.0 * random(ivec2(int(turn), 7))) / 0.9;
  if (age < 0.0 || age > 1.0 || random(ivec2(int(turn), 13)) > 0.1) return vec3(0.0);
  vec2 falls = normalize(vec2(random(ivec2(int(turn), 5)) - 0.5, 0.34));
  // A low strip of sky has only the end of its way.
  vec2 head = vec2(100.0 + 440.0 * random(ivec2(int(turn), 3)), uEye.x * (0.08 + 0.3 * random(ivec2(int(turn), 9)))) + age * falls * min(120.0, uEye.x * 0.6);
  float along = dot(head - u, falls), side = length(head - u - falls * along);
  if (along < 0.0 || along > 44.0 || side > 0.8) return vec3(0.0);
  return vec3(0.9, 0.95, 1.0) * (1.0 - along / 44.0) * sin(age * 3.1416);
}
`;
