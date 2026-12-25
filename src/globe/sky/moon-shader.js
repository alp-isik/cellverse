// The colors of the moon. Directions are the ones of the moon: x is its east, y its north, and z looks at the Earth.
import { NOISE, SKY_COLOR } from "../shader-tools.js";

// Its middle stands at its place in the picture, and around it the moon is a circle, also at the side of a wide window.
export const MOON_VERTEX = `
out vec3 vPoint;
void main() {
  vPoint = position;
  vec4 middle = modelViewMatrix[3];
  gl_Position = projectionMatrix * middle;
  vec2 across = (mat3(modelViewMatrix) * position).xy / length(middle.xyz);
  gl_Position.xy += across * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * gl_Position.w;
}`;

export const MOON_FRAGMENT = `
in vec3 vPoint;
out vec4 color;
// The map has 3 squares: the colors, and how steep the ground goes up to the east and to the north.
uniform sampler2D uMap;
uniform float uMapShare;
uniform vec3 uToSun;
// The same numbers as in build-moon.py. The hills are steeper than real, or they would not show in so small a moon.
const float FILL = 0.96, STEEPEST = 2.5, HILLS = 2.0;
const vec3 SKY = ${SKY_COLOR};
${NOISE}
vec3 squareAt(vec2 at, float square) { return texture(uMap, vec2((at.x + square) / 3.0, at.y), -0.5).rgb; }

void main() {
  vec3 p = normalize(vPoint);
  vec2 at = 0.5 + 0.5 * FILL * vec2(p.x, -p.y);
  vec3 ground = mix(vec3(0.6), squareAt(at, 0.0), uMapShare);
  // The dark seas stand out more to the eye than on the map.
  ground = pow(ground, vec3(1.7)) * 1.7;

  vec2 slope = (vec2(squareAt(at, 1.0).r, squareAt(at, 2.0).r) * 255.0 - 128.0) / (127.0 * STEEPEST) * HILLS * uMapShare;
  vec3 east = normalize(vec3(p.z, 0.0, -p.x)), north = cross(p, east);
  vec3 n = normalize(p - slope.x * east - slope.y * north);
  // The dust of the moon throws the light back to where it came from, so a full moon is as bright at its edge as in its middle.
  float sun = max(0.0, dot(n, uToSun)) * smoothstep(-0.06, 0.06, dot(p, uToSun));
  float light = 2.0 * sun / (sun + max(0.05, p.z));
  // The Earth shines on the dark part, most of all at a new moon: then the moon sees a full Earth.
  vec3 earthShine = vec3(0.1, 0.12, 0.16) * (0.5 - 0.5 * uToSun.z);
  // The color of the empty sky lies under it, or the dark part would be a black hole.
  color = vec4(unband(SKY + ground * (light + earthShine)), 1.0);
}`;
