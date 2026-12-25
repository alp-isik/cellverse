// A dot for each camera, lying on the ground: thinner towards the edge of the Earth, a color by day and a small lamp by night. It has
// the same size from far as from near. Where many cameras stand close, only some of them have a dot from far, and the others come as
// someone gets closer. The good cameras come first and are larger. The dots near the plus grow a little. All are drawn in one go.
import {
  Color,
  DynamicDrawUsage,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { getGaps } from "./dot-gaps.js";
import { DOT_STYLE, SPREAD } from "./dot-style.js";
import { DEGREES, toSpherePoint } from "./sphere.js";
import { NEAREST } from "./view.js";

// All in pixels of the page. The radius of a dot when the whole Earth shows, and from the nearest view.
const FAR_RADIUS = 2.2;
const NEAR_RADIUS = 3.4;
const GOOD_SIZE = 1.3;
// So far apart are the dots at least.
const FAR_GAP = 11;
const NEAR_GAP = 7;
// The mouse reaches the dots so many pixels around it.
const REACH = 26;
// How long a dot takes to come or to go.
const COME_MS = 180;

const VERTEX = `
in vec3 place;
in float good, share;
out vec2 vAt;
out float vRadius, vDay, vShare;
uniform float uRadius, uReach, uPixel;
// Where the mouse lies. Far away from every dot when it is not on the Earth.
uniform vec3 uMouse, uSun;
void main() {
  float grown = 1.0 - smoothstep(0.0, uReach, distance(place, uMouse));
  vec3 toEye = normalize(cameraPosition - place);
  vRadius = uRadius * mix(1.0, ${GOOD_SIZE}, good) * (1.0 + 0.5 * grown);
  vShare = share * smoothstep(0.02, 0.2, dot(place, toEye));
  vDay = smoothstep(-0.1, 0.16, dot(place, uSun));
  // Flat on the ground, and a bit up towards us, so a dot at the edge of the Earth does not get lost.
  vec3 up = normalize(place + 0.3 * toEye);
  vec3 east = normalize(vec3(up.z, 0.0, -up.x));
  vAt = position.xy * vRadius * ${SPREAD.toFixed(1)};
  vec3 spot = place + (east * vAt.x + cross(up, east) * vAt.y) * uPixel;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.0);
  if (vShare < 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
}`;

const FRAGMENT = `
in vec2 vAt;
in float vRadius, vDay, vShare;
out vec4 color;
uniform vec3 uColor;
${DOT_STYLE}
void main() {
  float away = length(vAt);
  color = dotAt(away / vRadius, fwidth(away) / vRadius, vDay, uColor) * vShare;
}`;

// sun: the direction of the sun, from earth.js.
export function createCameraDots(globe, { all, points }, dotColor, sun) {
  const corners = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = corners.index;
  geometry.setAttribute("position", corners.getAttribute("position"));
  geometry.setAttribute("place", new InstancedBufferAttribute(points, 3));
  const good = Float32Array.from(all, ({ isGood }) => (isGood ? 1 : 0));
  geometry.setAttribute("good", new InstancedBufferAttribute(good, 1));
  const gaps = getGaps(points, good);
  // How much of each dot shows, while it comes or goes.
  const shares = new InstancedBufferAttribute(new Float32Array(all.length), 1);
  shares.setUsage(DynamicDrawUsage);
  geometry.setAttribute("share", shares);
  let leastGap = 0;
  let lastMs = 0;

  const uniforms = {
    uRadius: { value: 0 },
    uReach: { value: 0 },
    // How long one pixel of the page is on the Earth.
    uPixel: { value: 0 },
    uMouse: { value: new Vector3(9, 9, 9) },
    uSun: { value: sun },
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

  // Gives true while a dot comes or goes.
  function stepShares(ms) {
    let isMoving = false;
    gaps.forEach((gap, i) => {
      const share = shares.array[i];
      const next =
        gap > leastGap ? Math.min(1, share + ms / COME_MS) : Math.max(0, share - ms / COME_MS);
      if (next !== share) {
        shares.array[i] = next;
        isMoving = true;
      }
    });
    shares.needsUpdate ||= isMoving;
    return isMoving;
  }

  globe.onFrame((nowMs) => {
    const pixel = globe.getDegreesPerPixel() * DEGREES;
    const height = (globe.view.distance - NEAREST) / (globe.getHomeDistance() - NEAREST);
    const near = (1 - Math.min(1, height)) ** 2;
    uniforms.uPixel.value = pixel;
    uniforms.uRadius.value = FAR_RADIUS + (NEAR_RADIUS - FAR_RADIUS) * near;
    uniforms.uReach.value = REACH * pixel;
    leastGap = (FAR_GAP + (NEAR_GAP - FAR_GAP) * near) * pixel;
    const ms = Math.min(50, nowMs - lastMs);
    lastMs = nowMs;
    return stepShares(ms);
  });
  globe.requestDraw();

  return {
    // If the camera with this number in the list has a dot, from where we look now.
    isShown: (index) => gaps[index] > leastGap,
    // The place that the mouse lies on, or null when it is not on the Earth.
    growNear(place) {
      if (place === null) {
        uniforms.uMouse.value.set(9, 9, 9);
      } else {
        uniforms.uMouse.value.set(...toSpherePoint(place.latitude, place.longitude));
      }
      globe.requestDraw();
    },
  };
}
