// A dot for each camera, flat on the Earth: small and half see-through, so many of them in one place melt into a soft haze. All
// dots are drawn in one go. The good cameras are larger and clearer from far, so one alone in the sea still shows. The dots near
// the plus grow a little.
import {
  Color,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { DEGREES, toSpherePoint } from "./sphere.js";
import { NEAREST } from "./view.js";

// The radius of a dot: on the Earth when the whole Earth shows, and in pixels of the screen from the nearest view.
const FAR_RADIUS = 0.0029;
const NEAR_PIXELS = 3.4;
// How much larger a good camera is from far, and its smallest radius on a small screen.
const GOOD_SIZE = 2.2;
const GOOD_PIXELS = 2.2;
// The plus reaches the dots so many pixels around it.
const REACH_PIXELS = 26;

const VERTEX = `
in vec3 place;
in float good;
out vec2 vAt;
out float vGrown, vGood;
uniform float uSize, uReach, uGoodSize;
// Where the plus lies. Far away from every dot when it is hidden.
uniform vec3 uPlus;
void main() {
  vAt = position.xy;
  vGood = good;
  vGrown = 1.0 - smoothstep(0.0, uReach, distance(place, uPlus));
  vec3 east = normalize(vec3(place.z, 0.0, -place.x));
  vec3 north = cross(place, east);
  vec3 spot = place * 1.0008 + (east * position.x + north * position.y) *
    uSize * mix(1.0, uGoodSize, good) * (1.0 + 0.9 * vGrown);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.0);
}`;

const FRAGMENT = `
in vec2 vAt;
in float vGrown, vGood;
out vec4 color;
uniform vec3 uColor;
uniform float uStrength;
void main() {
  float away = length(vAt);
  float soft = max(0.35, fwidth(away));
  float disc = 1.0 - smoothstep(1.0 - soft, 1.0, away);
  color = vec4(uColor, disc * mix(max(uStrength, 0.9 * vGood), 1.0, vGrown));
}`;

export function createCameraDots(globe, { all, points }, dotColor) {
  const corners = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = corners.index;
  geometry.setAttribute("position", corners.getAttribute("position"));
  geometry.setAttribute("place", new InstancedBufferAttribute(points, 3));
  const good = Float32Array.from(all, ({ isGood }) => (isGood ? 1 : 0));
  geometry.setAttribute("good", new InstancedBufferAttribute(good, 1));

  const color = new Color(dotColor).convertLinearToSRGB();
  const uniforms = {
    uSize: { value: 0 },
    uReach: { value: 0 },
    uGoodSize: { value: 1 },
    uPlus: { value: new Vector3(9, 9, 9) },
    uColor: { value: color },
    uStrength: { value: 0 },
  };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  globe.scene.add(mesh);

  globe.onFrame(() => {
    const radians = globe.getDegreesPerPixel() * DEGREES;
    const height = (globe.view.distance - NEAREST) / (globe.getHomeDistance() - NEAREST);
    const near = (1 - Math.min(1, height)) ** 2;
    uniforms.uSize.value = FAR_RADIUS + (NEAR_PIXELS * radians - FAR_RADIUS) * near;
    uniforms.uGoodSize.value = Math.max(
      GOOD_SIZE + (1 - GOOD_SIZE) * near,
      (GOOD_PIXELS * radians) / uniforms.uSize.value,
    );
    uniforms.uReach.value = REACH_PIXELS * radians;
    uniforms.uStrength.value = 0.3 + 0.45 * near;
  });
  globe.requestDraw();

  return {
    // The place that the plus lies on, or null when it is hidden.
    growNear(place) {
      if (place === null) {
        uniforms.uPlus.value.set(9, 9, 9);
      } else {
        uniforms.uPlus.value.set(...toSpherePoint(place.latitude, place.longitude));
      }
    },
  };
}
