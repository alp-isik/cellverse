// A dot for each camera: small, round and sharp, and as large on the screen from far as from near. Where many cameras stand close,
// only some of them have a dot from far, and the others come as someone gets closer. The good cameras come first and are larger. The
// dots near the plus grow a little. All dots are drawn in one go.
import {
  Color,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { getGaps } from "./dot-gaps.js";
import { DEGREES, toSpherePoint } from "./sphere.js";
import { NEAREST } from "./view.js";

// All in pixels of the page. The radius of a dot when the whole Earth shows, and from the nearest view.
const FAR_RADIUS = 2.1;
const NEAR_RADIUS = 3.4;
const GOOD_SIZE = 1.35;
// So far apart are the dots at least.
const FAR_GAP = 11;
const NEAR_GAP = 6;
// The plus reaches the dots so many pixels around it.
const REACH = 26;

const VERTEX = `
in vec3 place;
in float good, gap;
out vec2 vAt;
out float vRadius;
uniform float uRadius, uReach, uGap;
uniform vec2 uWindow;
// Where the plus lies. Far away from every dot when it is hidden.
uniform vec3 uPlus;
const float EDGE = 1.5;
void main() {
  float grown = 1.0 - smoothstep(0.0, uReach, distance(place, uPlus));
  float room = smoothstep(uGap, uGap * 1.12, gap);
  // Smaller towards the edge of the Earth, and gone behind it.
  float facing = smoothstep(0.0, 0.12, dot(place, normalize(cameraPosition - place)));
  vRadius = uRadius * mix(1.0, ${GOOD_SIZE}, good) * (1.0 + 0.6 * grown) * room * facing;
  vAt = position.xy * (vRadius + EDGE);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
  gl_Position.xy += vAt * 2.0 / uWindow * gl_Position.w;
  if (vRadius < 0.3) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
}`;

// A thin dark ring around the color, so a dot stays clear on white clouds.
const FRAGMENT = `
in vec2 vAt;
in float vRadius;
out vec4 color;
uniform vec3 uColor;
uniform float uPixel;
void main() {
  float away = length(vAt);
  float disc = 1.0 - smoothstep(vRadius - 0.5 * uPixel, vRadius + 0.5 * uPixel, away);
  float ring = 0.45 * (1.0 - smoothstep(vRadius, vRadius + 1.5, away));
  color = vec4(uColor * disc, max(disc, ring));
}`;

export function createCameraDots(globe, { all, points }, dotColor) {
  const corners = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = corners.index;
  geometry.setAttribute("position", corners.getAttribute("position"));
  geometry.setAttribute("place", new InstancedBufferAttribute(points, 3));
  const good = Float32Array.from(all, ({ isGood }) => (isGood ? 1 : 0));
  geometry.setAttribute("good", new InstancedBufferAttribute(good, 1));
  const gaps = getGaps(points, good);
  geometry.setAttribute("gap", new InstancedBufferAttribute(gaps, 1));

  const uniforms = {
    uRadius: { value: 0 },
    uReach: { value: 0 },
    uGap: { value: 0 },
    uPixel: { value: 1 },
    uWindow: { value: new Vector2(1, 1) },
    uPlus: { value: new Vector3(9, 9, 9) },
    uColor: { value: new Color(dotColor).convertLinearToSRGB() },
  };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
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
    uniforms.uRadius.value = FAR_RADIUS + (NEAR_RADIUS - FAR_RADIUS) * near;
    uniforms.uGap.value = (FAR_GAP + (NEAR_GAP - FAR_GAP) * near) * radians;
    uniforms.uReach.value = REACH * radians;
    uniforms.uPixel.value = 1 / globe.renderer.getPixelRatio();
    uniforms.uWindow.value.set(globe.size.width, globe.size.height);
  });
  globe.requestDraw();

  return {
    // If the camera with this number in the list has a dot, from where we look now.
    isShown: (index) => gaps[index] > uniforms.uGap.value,
    // The place that the plus lies on, or null when it is hidden.
    growNear(place) {
      if (place === null) {
        uniforms.uPlus.value.set(9, 9, 9);
      } else {
        uniforms.uPlus.value.set(...toSpherePoint(place.latitude, place.longitude));
      }
      globe.requestDraw();
    },
  };
}
