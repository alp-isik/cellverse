// The colors around the Earth. Each pixel follows its line of sight out of the camera.
import { NOISE, ON_PICTURE, SKY_COLOR } from "../shader-tools.js";

export const SPACE_VERTEX = `
out vec3 vWay;
void main() {
  vWay = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// The air over the edge of the ball. The sun lights it from low down: then it is warm at the ground and blue above.
export const AIR_FRAGMENT = `
in vec3 vWay;
out vec4 color;
uniform vec3 uSun;
${NOISE}
void main() {
  vec3 way = normalize(vWay);
  // Where the line of sight comes nearest to the Earth.
  vec3 nearest = cameraPosition - way * dot(cameraPosition, way);
  float distance_ = length(cameraPosition);
  float sun = dot(normalize(nearest), uSun);
  // With the sun behind the Earth, its light comes through the whole ring, most of all on the side of the sun.
  float behindEarth = smoothstep(0.6, 1.0, -dot(uSun, cameraPosition / distance_));
  float low = exp(-pow((sun + 0.02) / 0.2, 2.0)) * (1.0 - 0.6 * behindEarth);
  float day = max(smoothstep(-0.3, 0.4, sun), behindEarth * (0.22 + 0.3 * smoothstep(-0.3, 0.3, sun)));
  // The air has the same size on the screen from near and far, and it looks thicker where the sun is low.
  float high = max(0.0, length(nearest) - 1.0) * 150.0 * max(1.0, 3.6 / (distance_ - 1.0)) / (1.0 + 0.5 * low);
  vec3 tint = mix(vec3(0.2, 0.4, 0.85), vec3(0.56, 0.77, 0.98), exp(-high / 1.5));
  tint = mix(tint, vec3(1.0, 0.66, 0.42), 0.8 * low * exp(-high / 0.9));
  vec3 night = vec3(0.09, 0.17, 0.36) * 0.4 * exp(-high / 1.8);
  vec3 c = night + tint * (0.5 * exp(-high / 1.5) + 0.17 * exp(-high / 6.0)) * day;
  // Near the sun the lowest air burns in a thin bright line: the first light of a sunrise, seen from space.
  float nearSun = acos(clamp(dot(way, uSun), -1.0, 1.0));
  float line = exp(-pow(high / 1.1, 2.0));
  c += line * (vec3(1.0, 0.93, 0.8) * 1.6 * exp(-nearSun / 0.045) + vec3(1.0, 0.6, 0.32) * 0.6 * exp(-nearSun / 0.12));
  color = vec4(unband(c), 1.0);
}`;

export const SKY_FRAGMENT = `
in vec3 vWay;
out vec4 color;
uniform vec3 uSun;
// How far the stars are turned against the Earth, in radians.
uniform float uStarTurn, uPixelsPerRadian, uSunRadius;
${NOISE}${ON_PICTURE}
// From the Earth to the stars: x points to where the sun stands in spring, z to the pole of the sky.
vec3 toStars(vec3 way) {
  float turn = atan(way.x, way.z) + uStarTurn;
  float level = length(way.xz);
  return vec3(cos(turn) * level, sin(turn) * level, way.y);
}

// One star at most in each cell of a grid. cells: how fine the grid is.
vec3 starsAt(vec3 way, float cells, float share, float least, float most, float edge) {
  ivec3 cell = ivec3(floor(way * cells));
  if (random(cell + 300) > share) return vec3(0.0);
  vec3 star = normalize((vec3(cell) + 0.2 + 0.6 * vec3(random(cell + 11), random(cell + 23), random(cell + 37))) / cells);
  float away = length(cross(way, star)) * uPixelsPerRadian;
  float bright = mix(least, most, pow(random(cell + 51), 3.0));
  vec3 tint = mix(vec3(0.72, 0.83, 1.0), vec3(1.0, 0.86, 0.68), random(cell + 71));
  return tint * bright * (1.0 - smoothstep(edge * 0.35, edge, away) + 0.12 * exp(-away / 3.0));
}

// A band around the whole sky, with clouds of light and dark lanes. It lies where the real milky way is.
vec3 milkyWayAt(vec3 way) {
  const vec3 POLE = vec3(-0.868, -0.198, 0.456), START = vec3(-0.055, -0.873, -0.484);
  float side = dot(way, POLE);
  float along = atan(dot(way, cross(POLE, START)), dot(way, START));
  float cloud = noise(way * 9.0 + 5.0) * 0.5 + noise(way * 24.0 + 40.0) * 0.3 + noise(way * 60.0) * 0.2;
  float core = exp(-along * along * 0.55);
  float band = exp(-pow(side / (0.13 + 0.07 * core), 2.0));
  float lane = 1.0 - 0.8 * exp(-pow((side + 0.02 - 0.05 * (noise(way * 7.0 + 90.0) - 0.5)) / 0.035, 2.0)) * smoothstep(0.3, 0.65, noise(way * 14.0 + 17.0));
  return mix(vec3(0.3, 0.38, 0.62), vec3(0.62, 0.5, 0.52), core) * band * pow(cloud, 1.6) * lane * (0.34 + 0.5 * core);
}

void main() {
  vec3 way = normalize(vWay), stars = toStars(way);
  vec3 c = ${SKY_COLOR} + milkyWayAt(stars) * 0.4;
  c += starsAt(stars, 90.0, 0.3, 0.12, 0.6, 1.6) + starsAt(stars, 34.0, 0.1, 0.4, 1.0, 2.4);
  // The sun is a white disc. Low over the edge of the Earth its light comes through the air: there it is orange.
  float away = length(onPicture(way) - onPicture(uSun));
  float high = length(cameraPosition - way * dot(cameraPosition, way)) - 1.0;
  vec3 sun = mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.99, 0.96), smoothstep(0.0, 0.02, high));
  float soft = 1.0 / uPixelsPerRadian;
  c = mix(c, sun, step(0.0, dot(way, uSun)) * (1.0 - smoothstep(uSunRadius - soft, uSunRadius + soft, away)));
  color = vec4(unband(c), 1.0);
}`;

// The light that spreads in the eye: strong next to the sun and soon weak, with many fine rays that are hard to see one by one.
export const GLARE_FRAGMENT = `
in vec3 vWay;
out vec4 color;
// The middle of the part of the sun that shows, and how much of the sun that is.
uniform vec3 uMiddle;
uniform float uShown, uSunRadius;
${NOISE}${ON_PICTURE}
void main() {
  vec3 way = normalize(vWay);
  vec2 fromSun = onPicture(way) - onPicture(uMiddle);
  float away = length(fromSun);
  // 1 at the edge of what shows, and 1 more for each radius of the sun.
  float far = 1.0 + max(0.0, away / uSunRadius - uShown);
  // Which way from the sun, as a point on a circle, so the rays have no seam.
  vec3 side = vec3(normalize(fromSun + 1e-6), 0.0);
  float rays = 0.6 * noise(side * 6.0 + 3.0) + 0.4 * noise(side * 30.0 + 60.0);
  float corona = exp(-(far - 1.0) / (0.55 + 0.3 * rays));
  float veil = (0.85 + 0.3 * rays) / (far * far);
  // The square ends where the glare is gone.
  float end = 1.0 - smoothstep(0.4, 1.0, away / REACH);
  vec3 c = vec3(1.0, 0.95, 0.86) * 0.6 * corona + vec3(1.0, 0.9, 0.78) * 0.36 * veil + vec3(0.8, 0.87, 1.0) * 0.06 / far;
  // The first small piece of the sun is already very bright.
  color = vec4(unband(c * end * sqrt(uShown)), 1.0);
}`;
