// A dot for each camera, flat on the ground at its real place: thinner towards the edge of the Earth. It has the same size from far as
// from near. Two dots never touch, also with their light: where many cameras stand close, only some of them have a dot from far, the
// saved ones first, then the good ones, and the others come as someone gets closer. A saved one has a thin ring. The dots near the plus
// grow a little. All are drawn in one go.
//
// The road cameras are dots of their own, smaller and quieter. They keep away from all the others, and they show only when setNear says
// so. A saved one shows from far too, when it has room.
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
import { DOT_STYLE, LIGHT, SPREAD } from "./dot-style.js";
import { DEGREES, toSpherePoint } from "../sphere.js";

// All in pixels of the page. The radius of the core of a dot.
const RADIUS = 2.2;
const GOOD_SIZE = 1.2;
const QUIET_SIZE = 0.8;
const QUIET_SHARE = 0.75;
const GROWN_SIZE = 1.3;
export const LARGEST_RADIUS = RADIUS * GOOD_SIZE * GROWN_SIZE * LIGHT;
// So far apart are the middles of two dots at least: more than the light of both, also when they grow under the mouse.
export const GAP = 20;
// The mouse reaches the dots so many pixels around it.
const REACH = 26;
// How long a dot takes to come or to go.
const COME_MS = 180;

const VERTEX = `
in vec3 place;
in float good, saved, share;
out vec2 vAt;
out float vRadius, vDay, vSaved, vShare;
uniform float uReach, uPixel, uSize, uMost;
// Where the mouse lies. Far away from every dot when it is not on the Earth.
uniform vec3 uMouse, uSun;
void main() {
  float grown = 1.0 - smoothstep(0.0, uReach, distance(place, uMouse));
  vec3 toEye = normalize(cameraPosition - place);
  vRadius = uSize * ${RADIUS} * mix(1.0, ${GOOD_SIZE}, good) * mix(1.0, ${GROWN_SIZE}, grown);
  vShare = uMost * share * smoothstep(0.02, 0.2, dot(place, toEye));
  vSaved = saved;
  vDay = smoothstep(-0.1, 0.16, dot(place, uSun));
  vec3 east = normalize(vec3(place.z, 0.0, -place.x));
  vAt = position.xy * vRadius * ${SPREAD.toFixed(1)};
  vec3 spot = place + (east * vAt.x + cross(place, east) * vAt.y) * uPixel;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.0);
  if (vShare < 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
}`;

const FRAGMENT = `
in vec2 vAt;
in float vRadius, vDay, vSaved, vShare;
out vec4 color;
uniform vec3 uColor;
${DOT_STYLE}
void main() {
  float away = length(vAt);
  color = dotAt(away / vRadius, fwidth(away) / vRadius, vDay, vSaved, uColor) * vShare;
}`;

// The gaps of a second list of dots, that gives way to every dot of the first one.
function getGapsBehind(first, points, ranks) {
  const joined = new Float32Array(first.length + points.length);
  joined.set(first);
  joined.set(points, first.length);
  const count = first.length / 3;
  const most = Math.max(...ranks) + 1;
  return getGaps(joined, [...new Array(count).fill(most), ...ranks]).subarray(count);
}

// sun: the direction of the sun, from earth.js. inFront: the points of the other dots, for the quiet dots of the road cameras.
export function createCameraDots(globe, { all, points }, dotColor, sun, inFront = null) {
  const isQuiet = inFront !== null;
  const measure = (ranks) =>
    isQuiet ? getGapsBehind(inFront, points, ranks) : getGaps(points, ranks);
  const corners = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = corners.index;
  geometry.setAttribute("position", corners.getAttribute("position"));
  geometry.setAttribute("place", new InstancedBufferAttribute(points, 3));
  const good = Float32Array.from(all, ({ isGood }) => (isGood ? 1 : 0));
  geometry.setAttribute("good", new InstancedBufferAttribute(good, 1));
  const saved = new InstancedBufferAttribute(new Float32Array(all.length), 1);
  geometry.setAttribute("saved", saved);
  let gaps = measure(good);
  let isNear = !isQuiet;
  // How much of each dot shows, while it comes or goes.
  const shares = new InstancedBufferAttribute(new Float32Array(all.length), 1);
  shares.setUsage(DynamicDrawUsage);
  geometry.setAttribute("share", shares);
  // Before the first frame no dot has its room yet.
  let leastGap = Infinity;
  let lastMs = 0;

  const uniforms = {
    uReach: { value: 0 },
    // How long one pixel of the page is on the Earth.
    uPixel: { value: 0 },
    uSize: { value: isQuiet ? QUIET_SIZE : 1 },
    uMost: { value: isQuiet ? QUIET_SHARE : 1 },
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

  const hasRoom = (i) => gaps[i] > leastGap && (isNear || saved.array[i] === 1);

  // Gives true while a dot comes or goes.
  function stepShares(ms) {
    let isMoving = false;
    gaps.forEach((_, i) => {
      const share = shares.array[i];
      const step = ms / COME_MS;
      const next = hasRoom(i) ? Math.min(1, share + step) : Math.max(0, share - step);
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
    uniforms.uPixel.value = pixel;
    uniforms.uReach.value = REACH * pixel;
    leastGap = GAP * pixel;
    const ms = Math.min(50, nowMs - lastMs);
    lastMs = nowMs;
    return stepShares(ms);
  });
  globe.requestDraw();

  return {
    // isSaved(camera): these get the ring, and room before all others.
    showSaved(isSaved) {
      const next = Float32Array.from(all, (camera) => (isSaved(camera) ? 1 : 0));
      if (next.every((one, i) => one === saved.array[i])) {
        return;
      }
      saved.copyArray(next).needsUpdate = true;
      gaps = measure(good.map((one, i) => one + 2 * next[i]));
      // No soft change here: a dot that comes would lie on the one that goes.
      shares.copyArray(gaps.map((_, i) => (hasRoom(i) ? 1 : 0))).needsUpdate = true;
      globe.requestDraw();
    },
    // Only one kind of dots shows at a time: those of the cameras or those of the films.
    setVisible(isVisible) {
      mesh.visible = isVisible;
      globe.requestDraw();
    },
    // Someone looks from near, or not any more.
    setNear(next) {
      if (isNear !== next) {
        isNear = next;
        globe.requestDraw();
      }
    },
    // If the camera with this number in the list has a dot, from where we look now.
    isShown: hasRoom,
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
